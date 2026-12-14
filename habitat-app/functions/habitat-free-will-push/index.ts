import webpush from "npm:web-push@3.6.7";

const origin = "https://iamjayciej.github.io";
const subject = origin + "/THE-HABITAT/habitat-app/app/";
const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const cors = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
function reply(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...cors}});}
async function rpc(name:string,args:Record<string,unknown>={},token=serviceKey,key=serviceKey){
 const response=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(args),signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("Database operation failed");return response.json();
}
function endpointOK(raw:string){try{
 const u=new URL(raw);
 return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(u.hostname)&&/^\/[A-Za-z0-9_./%~+=:-]+$/.test(u.pathname)&&u.href===raw;
}catch{return false;}}
async function keys(){
 const existing=await rpc("habitat_push_keys",{p_candidate:null});
 if(existing)return existing;
 return rpc("habitat_push_keys",{p_candidate:webpush.generateVAPIDKeys()});
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Not authorized"},403);
 try{
  const text=await req.text();if(text.length>1024)return reply({error:"Invalid request"},400);
  let body;try{body=JSON.parse(text);}catch{return reply({error:"Invalid request"},400);}
  if(body.action==="config"){
   const authorization=req.headers.get("authorization")||"";
   if(!authorization.startsWith("Bearer "))return reply({error:"Not authorized"},401);
   const token=authorization.slice(7);
   const auth=await fetch(url+"/auth/v1/user",{headers:{apikey:anonKey,Authorization:authorization},signal:AbortSignal.timeout(10000)});
   if(!auth.ok)return reply({error:"Not authorized"},401);
   if(!await rpc("is_member",{},token,anonKey))return reply({error:"Not authorized"},403);
   const vapid=await keys();return reply({publicKey:vapid.publicKey});
  }
  if(body.action!=="worker")return reply({error:"Unknown action"},400);
  const workerToken=req.headers.get("x-habitat-worker")||"";
  if(workerToken.length!==64||!await rpc("habitat_push_worker_auth",{p_token:workerToken}))return reply({error:"Not authorized"},401);
  // Provision credentials only inside the server, never log, return or expose private material.
  const vapid=await keys();
  if(body.selftest===true){
   const key=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
   const raw=new Uint8Array(await crypto.subtle.exportKey("raw",key.publicKey));
   const b64=(v:Uint8Array)=>btoa(String.fromCharCode(...v)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
   const req=webpush.generateRequestDetails({endpoint:"https://fcm.googleapis.com/fcm/send/HABITAT_OFFLINE_SELFTEST",keys:{p256dh:b64(raw),auth:b64(crypto.getRandomValues(new Uint8Array(16)))}},JSON.stringify({kind:"free-will"}),{TTL:300,vapidDetails:{subject,publicKey:vapid.publicKey,privateKey:vapid.privateKey}});
   return reply({encrypted:!!req.body&&req.body.length>20,method:req.method});
  }
  const jobs=await rpc("habitat_push_claim",{p_limit:10});
  const results=await Promise.all(jobs.map(async(job:any)=>{
   const common={p_subscription:job.subscription_id,p_delivery:job.delivery_key,p_attempt:job.attempt};
   let outcome="cancelled";
   try{
    if(await rpc("habitat_push_validate",common)&&endpointOK(job.endpoint)){
     // Use vetted HTTPS hosts and no redirects. Payload contains no user or workflow information.
     const request=webpush.generateRequestDetails({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_secret}},JSON.stringify({kind:"free-will"}),{TTL:300,urgency:"normal",topic:"habitat-free-will",vapidDetails:{subject,publicKey:vapid.publicKey,privateKey:vapid.privateKey}});
     const response=await fetch(request.endpoint,{method:request.method,headers:request.headers as Record<string,string>,body:request.body as unknown as BodyInit,redirect:"error",signal:AbortSignal.timeout(10000)});
     outcome=response.ok?"sent":response.status===404||response.status===410?"gone":response.status===429||response.status>=500?"retry":"failed";
     await response.body?.cancel();
    }
   }catch{outcome="failed";} // Ambiguous network outcomes are not retried; avoid duplicate pushes.
   try{await rpc("habitat_push_finish",{...common,p_result:outcome});return outcome;}catch{return "unrecorded";}
  }));
  return reply({claimed:jobs.length,results:results.reduce((a:Record<string,number>,x:string)=>(a[x]=(a[x]||0)+1,a),{})});
 }catch{return reply({error:"Push service unavailable"},503);}
});
