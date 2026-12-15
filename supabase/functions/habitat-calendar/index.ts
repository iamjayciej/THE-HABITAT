import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const ORIGIN="https://iamjayciej.github.io";
const APP=ORIGIN+"/THE-HABITAT/habitat-app/app/";
const SB=Deno.env.get("SUPABASE_URL")!;
const REDIRECT=SB+"/functions/v1/habitat-calendar";
const SCOPES=["openid","email","https://www.googleapis.com/auth/calendar.calendarlist.readonly","https://www.googleapis.com/auth/calendar.events.readonly"].join(" ");
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const admin=createClient(SB,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const enc=new TextEncoder(),dec=new TextDecoder();
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{...CORS,"Content-Type":"application/json"}});}
function redirect(code:string){return new Response(null,{status:303,headers:{Location:APP+"?calendar="+code,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});}
function b64(a:Uint8Array){return btoa(String.fromCharCode(...a)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64(s:string){return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));}
function random(){return b64(crypto.getRandomValues(new Uint8Array(32)));}
async function digest(s:string){return b64(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))));}
async function key(){const raw=unb64(Deno.env.get("GOOGLE_CALENDAR_TOKEN_KEY")||"");if(raw.length!==32)throw Error("configuration");return await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);}
async function seal(value:string,context:string){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(context)},await key(),enc.encode(value));return b64(iv)+"."+b64(new Uint8Array(data));}
async function unseal(value:string,context:string){const [iv,data]=value.split(".");return dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(iv),additionalData:enc.encode(context)},await key(),unb64(data)));}
function credentials(){const client_id=Deno.env.get("GOOGLE_CALENDAR_CLIENT_ID"),client_secret=Deno.env.get("GOOGLE_CALENDAR_CLIENT_SECRET");if(!client_id||!client_secret)throw Error("configuration");return {client_id,client_secret};}
async function configReady(){try{credentials();await key();return true;}catch{return false;}}
async function token(params:Record<string,string>){const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({...credentials(),...params})});if(!r.ok)throw Error("Google authorization unavailable");return await r.json();}
async function google(path:string,access:string){const r=await fetch("https://www.googleapis.com/calendar/v3/"+path,{headers:{Authorization:"Bearer "+access}});if(!r.ok)throw Error("Google Calendar unavailable");return await r.json();}
async function calendars(access:string){const r=await google("users/me/calendarList?maxResults=250&fields=nextPageToken,items(id,summary,primary,selected,hidden,accessRole)",access);return {items:(r.items||[]).filter((x:any)=>!x.hidden&&x.accessRole!=="none"&&x.accessRole!=="freeBusyReader").map((x:any)=>({id:x.id,title:x.summary||"Calendar",primary:!!x.primary,selected:!!x.selected})),partial:!!r.nextPageToken};}
async function accessFor(row:any){const refresh_token=await unseal(row.encrypted_refresh,row.owner_id+":"+row.slot);const r=await token({grant_type:"refresh_token",refresh_token});return r.access_token;}
async function callback(req:Request){
 const url=new URL(req.url),state=url.searchParams.get("state"),code=url.searchParams.get("code");
 if(!state||state.length>128)return redirect("unavailable");
 const hash=await digest(state);
 const {data:pending,error}=await admin.from("habitat_calendar_oauth_states").delete().eq("state_hash",hash).select("owner_id,slot,verifier,expires_at").maybeSingle();
 if(error||!pending||Date.parse(pending.expires_at)<Date.now()||!code||url.searchParams.has("error"))return redirect("cancelled");
 try{
  const result=await token({grant_type:"authorization_code",code,redirect_uri:REDIRECT,code_verifier:pending.verifier});
  if(!result.refresh_token||!result.access_token)return redirect("permission");
  const info=await fetch("https://openidconnect.googleapis.com/v1/userinfo",{headers:{Authorization:"Bearer "+result.access_token}});
  if(!info.ok)return redirect("unavailable");
  const identity=await info.json();if(!identity.email||!identity.email_verified)return redirect("unavailable");
  const list=await calendars(result.access_token);
  const chosen=list.items.filter((x:any)=>pending.slot==="team"?x.title.toLowerCase()==="team events":x.primary||x.selected).slice(0,8).map((x:any)=>x.id);
  const encrypted_refresh=await seal(result.refresh_token,pending.owner_id+":"+pending.slot);
  const saved=await admin.from("habitat_calendar_connections").upsert({owner_id:pending.owner_id,slot:pending.slot,google_email:identity.email.toLowerCase(),encrypted_refresh,selected_calendars:chosen,updated_at:new Date().toISOString()},{onConflict:"owner_id,slot"});
  if(saved.error)return redirect("unavailable");
  return redirect("connected");
 }catch{return redirect("unavailable");}
}

/* Scheduled, private reminder bridge. Google titles never enter the reminder
   database or push payload. A one-use database token authorizes this worker. */
async function calendarAlertWorker(req:Request){
 const auth=req.headers.get("x-habitat-calendar-worker");
 if(!auth||!/^([0-9a-f]{64})$/.test(auth))return json({error:"Forbidden"},403);
 const claim=await admin.rpc("habitat_pulse_calendar_claim",{p_token:auth});
 if(claim.error||claim.data!==true)return json({error:"Forbidden"},403);
 if(!await configReady())return json({ok:false,reason:"configuration"},503);
 const owners=await admin.rpc("habitat_pulse_calendar_owners");
 if(owners.error)return json({ok:false,reason:"owners"},503);
 const ownerIds=(owners.data||[]).map((x:any)=>x.owner_id);
 if(!ownerIds.length)return json({ok:true,queued:0});
 const rows=await admin.from("habitat_calendar_connections").select("owner_id,slot,encrypted_refresh,selected_calendars,updated_at").in("owner_id",ownerIds);
 if(rows.error)return json({ok:false,reason:"connections"},503);
 const from=new Date(),to=new Date(+from+30*60000);let queued=0,failed=0;
 await Promise.all((rows.data||[]).map(async(row:any)=>{
  try{
   const access=await accessFor(row),events:any[]=[];
   await Promise.all((row.selected_calendars||[]).slice(0,8).map(async(id:string)=>{
    try{
     const params=new URLSearchParams({timeMin:from.toISOString(),timeMax:to.toISOString(),singleEvents:"true",orderBy:"startTime",maxResults:"100",fields:"nextPageToken,items(id,summary,start,end,status)"});
     const page=await google("calendars/"+encodeURIComponent(id)+"/events?"+params,access);
     if(page.nextPageToken)failed++;
     for(const event of page.items||[]){
      if(event.status==="cancelled"||!event.start?.dateTime)continue;
      const time=Date.parse(event.start.dateTime);if(!Number.isFinite(time)||time<+from||time>+to)continue;
      const hash=await crypto.subtle.digest("SHA-256",enc.encode([String(event.summary||event.id||"Busy").trim().toLowerCase(),new Date(time).toISOString(),event.end?.dateTime?new Date(event.end.dateTime).toISOString():""].join("|")));
      events.push({key:Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,"0")).join(""),start_at:new Date(time).toISOString()});
     }
    }catch{failed++;}
   }));
   if(events.length){
    const unique=[...new Map(events.map(e=>[e.key,e])).values()].slice(0,100);
    const result=await admin.rpc("habitat_pulse_calendar_enqueue",{p_owner:row.owner_id,p_slot:row.slot,p_version:row.updated_at,p_events:unique});
    if(result.error)failed++;else queued+=Number(result.data)||0;
   }
  }catch{failed++;}
 }));
 return json({ok:true,queued,partial:failed>0});
}

Deno.serve(async (req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
 if(req.method==="GET")return await callback(req);
 if(req.method==="POST"&&req.headers.has("x-habitat-calendar-worker")){try{return await calendarAlertWorker(req);}catch{return json({ok:false},503);}}
 if(req.method!=="POST"||req.headers.get("origin")!==ORIGIN)return json({error:"Forbidden"},403);
 try{
  const auth=req.headers.get("authorization");if(!auth?.startsWith("Bearer "))return json({error:"Sign in required"},401);
  const client=createClient(SB,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await client.auth.getUser();if(error||!user)return json({error:"Sign in required"},401);
  const member=await client.rpc("is_member");if(member.error||member.data!==true)return json({error:"Access denied"},403);
  const body=await req.json(),action=body.action,slot=body.slot;
  if(action==="status"){
   const r=await admin.from("habitat_calendar_connections").select("slot,google_email,selected_calendars,updated_at").eq("owner_id",user.id);
   if(r.error)throw Error("status");
   return json({configured:await configReady(),connections:r.data||[]});
  }
  if(!["personal","team"].includes(slot)&&action!=="events")return json({error:"Invalid calendar"},400);
  if(!await configReady())return json({error:"Google Calendar setup is incomplete"},503);
  if(action==="connect"){
   const state=random(),verifier=random();
   await admin.from("habitat_calendar_oauth_states").delete().eq("owner_id",user.id).eq("slot",slot);
   const r=await admin.from("habitat_calendar_oauth_states").insert({state_hash:await digest(state),owner_id:user.id,slot,verifier,expires_at:new Date(Date.now()+600000).toISOString()});
   if(r.error)throw Error("state");
   const url=new URL("https://accounts.google.com/o/oauth2/v2/auth");
   url.search=new URLSearchParams({client_id:credentials().client_id,redirect_uri:REDIRECT,response_type:"code",scope:SCOPES,access_type:"offline",prompt:"consent select_account",state,code_challenge:await digest(verifier),code_challenge_method:"S256"}).toString();
   return json({url:url.toString()});
  }
  if(action==="events"){
   const from=new Date(body.from),to=new Date(body.to);
   if(!Number.isFinite(+from)||!Number.isFinite(+to)||+to<=+from||+to-+from>45*86400000)return json({error:"Invalid date range"},400);
   const slots=body.filter==="personal"?["personal"]:body.filter==="team"?["team"]:["personal","team"];
   const r=await admin.from("habitat_calendar_connections").select("*").eq("owner_id",user.id).in("slot",slots);
   if(r.error)throw Error("connections");
   let partial=false;const events:any[]=[];
   await Promise.all((r.data||[]).map(async(row:any)=>{
    try{const access=await accessFor(row),list=await calendars(access);partial||=list.partial;
     await Promise.all(list.items.filter((x:any)=>row.selected_calendars.includes(x.id)).slice(0,8).map(async(c:any)=>{
      try{const params=new URLSearchParams({timeMin:from.toISOString(),timeMax:to.toISOString(),singleEvents:"true",orderBy:"startTime",maxResults:"250",fields:"nextPageToken,items(id,summary,start,end,status,htmlLink)"});
       const page=await google("calendars/"+encodeURIComponent(c.id)+"/events?"+params,access);partial||=!!page.nextPageToken;
       for(const x of page.items||[]){if(x.status==="cancelled")continue;events.push({id:row.slot+":"+c.id+":"+x.id,title:x.summary||"Busy",start:x.start?.dateTime||x.start?.date,end:x.end?.dateTime||x.end?.date,allDay:!!x.start?.date,calendar:c.title,slot:row.slot});}
      }catch{partial=true;}
     }));
    }catch{partial=true;}
   }));
   return json({events,partial,connected:(r.data||[]).length});
  }
  const q=await admin.from("habitat_calendar_connections").select("*").eq("owner_id",user.id).eq("slot",slot).maybeSingle();
  if(q.error||!q.data)return json({error:"Calendar not connected"},404);
  const row=q.data;
  if(action==="disconnect"){
   const refresh=await unseal(row.encrypted_refresh,user.id+":"+slot);
   const revoke=await fetch("https://oauth2.googleapis.com/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({token:refresh})});
   const del=await admin.from("habitat_calendar_connections").delete().eq("owner_id",user.id).eq("slot",slot);
   if(del.error)throw Error("disconnect");
   return json({ok:true,revoked:revoke.ok});
  }
  const access=await accessFor(row),list=await calendars(access);
  if(action==="calendars")return json({calendars:list.items,selected:row.selected_calendars,partial:list.partial});
  if(action==="select"){
   const selected=body.selected;if(!Array.isArray(selected)||selected.length>8||selected.some((x:unknown)=>typeof x!=="string"||!list.items.some((c:any)=>c.id===x)))return json({error:"Select up to eight available calendars"},400);
   const u=await admin.from("habitat_calendar_connections").update({selected_calendars:[...new Set(selected)],updated_at:new Date().toISOString()}).eq("owner_id",user.id).eq("slot",slot);if(u.error)throw Error("selection");
   return json({ok:true});
  }
  return json({error:"Unknown action"},400);
 }catch{return json({error:"Calendar request unavailable. Check connection and try again."},503);}
});