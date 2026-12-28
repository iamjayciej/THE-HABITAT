/* Feed Director — private preview, never posts to Instagram. */
(function(){
  "use strict";
  const bucket="feed-director-covers", max=250, maxPins=3;
  let owner=null, plans=[], current=null, selected=null, busy=false, loaded=false, message="", error=false, urls=new Map(), serial=0, dragId=null;
  let mode="edit", refreshOrder=false, tab="grid", sheet=false, sheetScroll=0, framing=null;
  const root=()=>document.getElementById("feedDirector");
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
  const btn=(label,fn,cls="fd-action")=>{const b=el("button",cls,label);b.type="button";b.disabled=busy;b.onclick=fn;return b;};
  const authorized=()=>typeof user!=="undefined"&&user&&isAdmin&&db;
  const active=()=>authorized()&&owner===user.id;
  const plan=()=>plans.find(p=>p.id===current);
  const id=()=>crypto.randomUUID();
  const ideaList=()=>typeof ideas!=="undefined"?ideas:[];
  const findIdea=i=>ideaList().find(x=>x.id===i.idea_id);
  function caption(i){const a=findIdea(i);if(i.caption!=null)return i.caption;if(!a)return "";const s=String(a.body||"");const m=s.match(/(?:^|\n)CAPTION\s*\n+([\s\S]*)/i);return m?m[1].trim():s;}
  function reset(){serial++;owner=null;plans=[];current=null;selected=null;loaded=false;busy=false;dragId=null;mode="edit";refreshOrder=false;tab="grid";sheet=false;document.body.style.overflow="";urls.clear();message="";error=false;const r=root();if(r)r.replaceChildren();}
  function note(msg,err=false,scroll=false){message=msg;error=err;const nodes=root()?.querySelectorAll(".fd-status,.fd-upload-status,.fd-import-status")||[];nodes.forEach(n=>{n.textContent=msg;n.classList.toggle("fd-error",err);});if(scroll)root()?.querySelector(".fd-import-status")?.scrollIntoView({behavior:"smooth",block:"center"});}
  function assert(r){if(r.error)throw r.error;return r.data;}
  // Pinned first (stable), hidden excluded. Drafts normally sit before published
  // in the stored order; a pinned tile jumps ahead, as on the live grid.
  const visible=items=>items.filter(x=>!x.hidden).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
  // Instagram profile shape: main grid vs Reels tab. The API does not say
  // whether a reel also sits on the main grid, so placement is hers to set
  // on the edit card (on_grid) and governs main-grid presence only.
  // Like Instagram, the Reels tab shows EVERY reel, including reels also
  // on the main grid (Jaycie, 2026-12-28). Defaults: drafts and
  // photos/carousels plan on the main grid; published reels wait off-grid
  // until she places them. Pinned always shows on the main grid, as on IG.
  const onGrid=i=>!!i.pinned||i.on_grid===true||(i.on_grid==null&&(i.status==="draft"||i.kind!=="reel"));
  const inTab=(items,t)=>visible(items).filter(i=>t==="reels"?i.kind==="reel":onGrid(i));
  // One sequence both tabs and the edit sheet agree on: pinned published,
  // then drafts, then remaining published in stored order.
  const ordered=(items,t)=>{const rank=i=>i.pinned&&i.status!=="draft"?0:i.status==="draft"?1:2;return [...inTab(items,t)].sort((a,b)=>rank(a)-rank(b));};
  function blank(title,status="draft"){return {id:id(),title,status,kind:"reel",pinned:false,hidden:false,cover:null,x:50,y:50,zoom:100,idea_id:null,caption:null,on_grid:null,source_id:null,source_url:null,source_created_at:null,source_hash:null,imported_at:null};}
  async function run(fn){if(busy){note("Still working on the last step. Give it a moment, then try again.",false,true);return;}if(!active()){note("You are not signed in as the owner, so nothing was changed. Sign in and try again.",true,true);return;}const token=serial;busy=true;const controls=Array.from(root().querySelectorAll("button,select,input,textarea")).filter(x=>!x.disabled);controls.forEach(x=>x.disabled=true);note("Working…");let ok=false;try{const result=await fn(token);ok=true;if(token===serial)note(typeof result==="string"&&result?result:"Saved privately.");}catch(e){if(token===serial)note(e.message||String(e),true);}finally{if(token===serial){busy=false;if(ok)draw();else controls.forEach(x=>x.disabled=false);}}}
  async function load(){if(!authorized())return reset();if(owner!==user.id){reset();owner=user.id;}if(busy)return;const token=serial;busy=true;draw();try{
    const rows=assert(await db.from("feed_plans").select("*").order("created_at"));if(token!==serial)return;plans=rows||[];current=plans.some(p=>p.id===current)?current:(plans[0]?.id||null);loaded=true;message="";error=false;
  }catch(e){if(token===serial){note("Could not load Feed Director: "+e.message,true);}}finally{if(token===serial){busy=false;draw();}}}
  async function save(items,name,token){const p=plan();if(!p||token!==serial)return;const row=assert(await db.from("feed_plans").update({items,name:name||p.name,updated_at:new Date().toISOString()}).eq("id",p.id).eq("updated_at",p.updated_at).select().maybeSingle());if(!row)throw Error("This plan changed on another device. Refresh plans before editing again.");if(token===serial){plans=plans.map(x=>x.id===p.id?row:x);}}
  async function create(name,items,token){const row=assert(await db.from("feed_plans").insert({owner_id:owner,name:name.trim().slice(0,100),items}).select().single());if(token===serial){plans.push(row);current=row.id;selected=null;sheet=false;}}
  function newPlan(duplicate){const p=plan();const name=prompt(duplicate?"Name the copy":"Name this plan",duplicate?p.name+" — copy":"My feed plan");if(!name?.trim())return;run(t=>create(name,duplicate?p.items:[],t));}
  function mutate(fn){run(t=>{const copy=structuredClone(plan().items);fn(copy);if(copy.length>max)throw Error("A plan can hold up to 250 covers.");return save(copy,null,t);});}
  function move(from,to){if(from===to)return;mutate(a=>{const f=a.findIndex(i=>i.id===from),s=a.findIndex(i=>i.id===to);if(f<0||s<0||a[f].pinned!==a[s].pinned)return;const [v]=a.splice(f,1);a.splice(s,0,v);});}
  function step(item,dir){const a=ordered(plan().items,tab).filter(x=>!!x.pinned===!!item.pinned),i=a.findIndex(x=>x.id===item.id);if(a[i+dir])move(item.id,a[i+dir].id);}
  async function urlFor(path){const saved=urls.get(path);if(saved&&saved.expires>Date.now())return saved.url;const token=serial;const d=assert(await db.storage.from(bucket).createSignedUrl(path,900));if(token!==serial)return "";urls.set(path,{url:d.signedUrl,expires:Date.now()+840000});return d.signedUrl;}
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number(v)||lo));
  // Shoot Book framing: object-position + scale from the same point, so
  // horizontal/vertical/zoom move the crop exactly as previewed.
  function paintCover(im,f){const x=clamp(f.x??50,0,100),y=clamp(f.y??50,0,100),z=clamp(f.zoom??100,100,250);im.style.objectPosition=x+"% "+y+"%";im.style.transformOrigin=x+"% "+y+"%";im.style.transform="scale("+(z/100)+")";}
  function cover(tile,item){if(!item.cover){tile.append(el("span","fd-placeholder",item.title||"Cover pending"));return;}
    const im=el("img");im.alt=item.title||"Feed cover";paintCover(im,item);im.loading="lazy";im.onerror=()=>{if(im.isConnected){im.remove();tile.append(el("span","fd-placeholder","Cover unavailable — tap to replace"));}};tile.append(im);
    urlFor(item.cover).then(u=>{if(u&&im.isConnected)im.src=u;}).catch(()=>{if(im.isConnected){im.remove();tile.append(el("span","fd-placeholder","Cover unavailable"));}});
  }
  function inputFiles(multiple,fn,accept="image/*"){const input=el("input");input.type="file";input.accept=accept;input.multiple=multiple;input.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";document.body.append(input);input.onchange=()=>{const files=Array.from(input.files||[]);input.remove();if(files.length){note("Got "+files.length+" file"+(files.length===1?"":"s")+". Starting…",false,true);fn(files);}else note("No files came through from the picker, so nothing was imported. Tap the button and choose the .zip bundle itself.",true,true);};input.oncancel=()=>{input.remove();note("File picker closed with nothing selected. Nothing was imported.",false,true);};input.click();}
  // Preserve ordinary pictures; convert only if the phone supplies an unsupported or oversized image.
  async function compatibleImage(file){
    const allowed=["image/jpeg","image/png","image/webp","image/gif"];
    if(allowed.includes(file.type)&&file.size<=8388608)return file;
    const url=URL.createObjectURL(file);try{
      const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("This photo format could not be read. Choose a JPEG/PNG or a screenshot of the image."));img.src=url;});
      const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.88));if(!blob||blob.size>8388608)throw Error("This cover is too large. Try a smaller image or screenshot.");return blob;
    }finally{URL.revokeObjectURL(url);}
  }
  async function upload(file,token,progress){if(token!==serial)throw Error("Session changed.");note(progress||("Preparing "+(file.name||"cover")+"…"));const data=await compatibleImage(file);if(token!==serial)throw Error("Session changed.");const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[data.type];const path=owner+"/"+id()+"."+ext;note(progress||"Uploading cover…");assert(await db.storage.from(bucket).upload(path,data,{contentType:data.type,upsert:false}));return path;}
  async function replaceCover(file,item,token){
    const planId=plan().id,targetId=item.id,hash=await sha256Hex(file),path=await upload(file,token);
    if(token!==serial||!active())throw Error("Session changed. Please retry.");
    // Patch only the selected tile, keeping the latest captions, arrangement, and other covers intact.
    for(let attempt=0;attempt<3;attempt++){
      const latest=assert(await db.from("feed_plans").select("*").eq("id",planId).single());
      if(token!==serial||!active())throw Error("Session changed. Please retry.");
      const a=structuredClone(latest.items),target=a.find(x=>x.id===targetId);
      if(!target)throw Error("That post is no longer in this plan.");
      if((target.cover||null)!==(item.cover||null))throw Error("This reel's cover changed elsewhere. Refresh Feed Director and retry.");
      target.cover=path;if(hash)target.source_hash=hash;note("Saving cover for "+target.title+"…");
      const row=assert(await db.from("feed_plans").update({items:a,updated_at:new Date().toISOString()}).eq("id",planId).eq("updated_at",latest.updated_at).select().maybeSingle());
      if(row){if(token===serial){plans=plans.map(x=>x.id===row.id?row:x);selected=targetId;}return;}
    }
    throw Error("The feed was updated elsewhere while saving. Refresh and try again.");
  }

  /* ---------- import: hashing, dedupe, grid bundle, screenshots ---------- */
  const basename=name=>String(name||"").split(/[\\/]/).pop()||"";
  const titleFromName=name=>basename(name).replace(/\.[^.]+$/,"")||"Untitled cover";
  const isJsonFile=f=>/\.json$/i.test(f.name||"")||f.type==="application/json";
  const isImageFile=f=>String(f.type||"").startsWith("image/")||/\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name||"");
  const cleanSourceId=v=>v==null?null:(String(v).trim().slice(0,200)||null);
  const safeUrl=v=>{const s=typeof v==="string"?v.trim():"";return /^https?:\/\//i.test(s)?s.slice(0,2000):null;};
  const cleanDate=v=>{if(v==null||v==="")return null;const d=new Date(v);return Number.isNaN(d.getTime())?null:d.toISOString();};
  const kindOf=v=>["reel","photo","carousel"].includes(v)?v:"photo";
  async function sha256Hex(data){
    try{
      if(!globalThis.crypto?.subtle)return null;
      const buf=data instanceof ArrayBuffer?data:await data.arrayBuffer();
      const digest=await crypto.subtle.digest("SHA-256",buf);
      return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("");
    }catch{return null;}
  }
  async function prepareEntries(files){
    note("Checking covers for duplicates…");
    const entries=[];
    for(const file of files)entries.push({file,base:basename(file.name),lower:basename(file.name).toLowerCase(),hash:await sha256Hex(file),used:false});
    return entries;
  }
  // Covers added before source_hash existed have no stored hash, so a bundle
  // re-import could not recognise them. Best effort: fetch those covers once
  // (signed URL), hash the stored bytes, and remember the hash on the item.
  // Capped so a large plan never pulls hundreds of covers on phone data;
  // failures are ignored and dedupe simply falls back to stored hashes.
  async function backfillHashes(work,entries,token){
    const incoming=new Set(entries.map(e=>e.hash).filter(Boolean));
    if(!incoming.size)return {count:0,tooMany:false};
    const candidates=work.filter(i=>i.cover&&!i.source_hash);
    if(!candidates.length)return {count:0,tooMany:false};
    if(candidates.length>60)return {count:0,tooMany:true};
    let count=0,index=0;
    async function worker(){
      while(index<candidates.length){
        const item=candidates[index++];
        try{
          const u=await urlFor(item.cover);
          if(!u||token!==serial)continue;
          const res=await fetch(u,typeof AbortSignal!=="undefined"&&AbortSignal.timeout?{signal:AbortSignal.timeout(20000)}:undefined);
          if(!res.ok)continue;
          const hash=await sha256Hex(await res.blob());
          if(hash&&token===serial){item.source_hash=hash;count++;}
        }catch{/* dedupe stays best effort */}
      }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    return {count,tooMany:false};
  }
  // Apply manifest pin requests in manifest order without ever exceeding
  // three pins. Pinned drafts and published tiles the manifest does not
  // mention keep their pins and reserve their slots first.
  function applyPins(allItems,requests,beforePinned){
    const requested=new Set(requests.map(r=>r.item.id));
    let slots=Math.max(0,maxPins-allItems.filter(i=>i.pinned&&!requested.has(i.id)).length);
    let capped=0;
    for(const r of requests){
      if(r.item.pinned)continue; // her pins are never removed by an import
      if(r.pinned&&slots>0){r.item.pinned=true;slots--;}
      else if(r.pinned)capped++;
    }
    let changed=0;
    for(const item of allItems)if(beforePinned.has(item.id)&&beforePinned.get(item.id)!==!!item.pinned)changed++;
    return {capped,changed};
  }
  const setIfMissing=(item,key,value)=>{if(value!=null&&!item[key]){item[key]=value;return 1;}return 0;};
  function postTitle(post,entry){
    if(typeof post.title==="string"&&post.title.trim())return post.title.trim().slice(0,150);
    if(typeof post.caption==="string"){const line=post.caption.split(/\n/).map(s=>s.trim()).find(Boolean);if(line)return line.slice(0,150);}
    return entry?titleFromName(entry.file.name):"Instagram post";
  }
  /* ---------- .zip bundle reading (no library, works in iOS Safari) ----------
     iOS Files cannot multi-select a manifest .json together with 142 cover
     images in any practical way, and mixing image/* with .json in accept
     makes the picker hide or drop files silently. So the bundle .zip is
     opened right here: central directory, stored or deflated entries. */
  const isZipFile=f=>/\.zip$/i.test(f.name||"")||["application/zip","application/x-zip-compressed","application/x-zip"].includes(f.type);
  const mimeForName=name=>({jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",heic:"image/heic",heif:"image/heif",avif:"image/avif",json:"application/json"})[(name.split(".").pop()||"").toLowerCase()]||"application/octet-stream";
  async function unzipBundle(file){
    const buf=await file.arrayBuffer(),view=new DataView(buf),bytes=new Uint8Array(buf);
    let eocd=-1;
    for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-66000);i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break;}}
    if(eocd<0)throw Error("That .zip could not be opened. Choose the original bundle .zip file, not a folder.");
    const count=view.getUint16(eocd+10,true);let offset=view.getUint32(eocd+16,true);
    if(count>400)throw Error("That .zip holds too many files to import here ("+count+").");
    const decoder=new TextDecoder(),out=[];let total=0;
    for(let n=0;n<count;n++){
      if(view.getUint32(offset,true)!==0x02014b50)throw Error("That .zip looks damaged. Download the bundle again and retry.");
      const method=view.getUint16(offset+10,true),compSize=view.getUint32(offset+20,true),size=view.getUint32(offset+24,true);
      const nameLen=view.getUint16(offset+28,true),extraLen=view.getUint16(offset+30,true),commentLen=view.getUint16(offset+32,true);
      const local=view.getUint32(offset+42,true);
      const name=decoder.decode(bytes.subarray(offset+46,offset+46+nameLen));
      offset+=46+nameLen+extraLen+commentLen;
      if(name.endsWith("/")||name.includes("__MACOSX")||basename(name).startsWith("."))continue;
      if(!isJsonFile({name,type:""})&&!isImageFile({name,type:""}))continue;
      total+=size;if(total>67108864)throw Error("That bundle is too large to open on this device. Nothing was imported.");
      if(view.getUint32(local,true)!==0x04034b50)throw Error("That .zip looks damaged. Download the bundle again and retry.");
      const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
      const packed=bytes.subarray(start,start+compSize);let data;
      if(method===0)data=packed.slice();
      else if(method===8){
        if(typeof DecompressionStream==="undefined")throw Error("This browser cannot open .zip bundles. Update iOS, or select the manifest and covers instead.");
        const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        data=new Uint8Array(await new Response(stream).arrayBuffer());
      }else throw Error("That .zip uses a compression this browser cannot open. Re-zip it with standard compression and retry.");
      out.push(new File([data],basename(name),{type:mimeForName(name)}));
    }
    if(!out.length)throw Error("No manifest or cover images were found inside that .zip. Nothing was imported.");
    return out;
  }
  async function expandZips(files,token){
    const zips=files.filter(isZipFile);if(!zips.length)return files;
    const rest=files.filter(f=>!isZipFile(f)),expanded=[];
    for(const zip of zips){
      note("Opening "+(zip.name||"bundle")+"…",false,true);
      const inner=await unzipBundle(zip);
      if(token!==serial)throw Error("Session changed.");
      const covers=inner.filter(isImageFile).length,manifests=inner.filter(isJsonFile).length;
      note("Bundle opened: "+covers+" cover"+(covers===1?"":"s")+(manifests?" and the manifest":"")+". Checking for duplicates…",false,true);
      expanded.push(...inner);
    }
    return [...expanded,...rest];
  }
  async function importFiles(selected,token){
    const p=plan();if(!p)throw Error("Start a plan first, from the menu.");
    const files=await expandZips(selected,token);
    const jsonFiles=files.filter(isJsonFile);
    const imageFiles=files.filter(f=>!isJsonFile(f)&&isImageFile(f));
    const unsupported=files.length-jsonFiles.length-imageFiles.length;
    if(jsonFiles.length>1)throw Error("Select only one manifest .json file, together with its cover images.");
    let posts=null, exactGrid=false;
    if(jsonFiles.length){
      let manifest;
      try{manifest=JSON.parse(await jsonFiles[0].text());}
      catch{throw Error("That manifest .json could not be read. Check the file and select it again with its cover images.");}
      if(!manifest||typeof manifest!=="object"||!Array.isArray(manifest.posts))throw Error("That manifest has no posts list. Expected {source, username, exported_at, posts:[…]}.");
      if(!manifest.posts.length)throw Error("That manifest has no posts to import.");
      posts=manifest.posts; exactGrid=manifest.exact_grid===true||posts.some(x=>x&&Number.isFinite(x.grid_order)); if(exactGrid)posts=[...posts].sort((a,b)=>(Number.isFinite(a?.grid_order)?a.grid_order:1e9)-(Number.isFinite(b?.grid_order)?b.grid_order:1e9));
    }
    if(posts&&!imageFiles.length)throw Error("That is only the manifest, with no cover images, so nothing was imported. Tap “Import the .zip bundle” and choose the whole .zip file instead. You do not need to unzip it.");
    if(!posts&&!imageFiles.length)throw Error("No cover images, manifest or .zip bundle were in that selection, so nothing was imported. Tap “Import the .zip bundle” and choose the .zip file.");
    const entries=await prepareEntries(imageFiles);
    if(token!==serial)throw Error("Session changed.");
    const work=structuredClone(p.items);
    const originalIds=work.map(i=>i.id);
    const beforePinned=new Map(work.map(i=>[i.id,!!i.pinned]));
    const backfill=await backfillHashes(work,entries,token);
    if(token!==serial)throw Error("Session changed.");
    const existingHashes=new Set(work.map(i=>i.source_hash).filter(Boolean));
    const counts={skippedDuplicate:0,missing:0,ambiguous:0,linked:0,metadata:0,updated:0};
    const newBundle=[],newShots=[],manifestOrder=[],pinRequests=[],coverUpdates=[];
    const seenSource=new Set(),seenHash=new Set();
    if(posts){
      const byBase=new Map();
      for(const entry of entries){if(!byBase.has(entry.lower))byBase.set(entry.lower,[]);byBase.get(entry.lower).push(entry);}
      for(const post of posts){
        if(!post||typeof post!=="object"){counts.missing++;continue;}
        const sourceId=cleanSourceId(post.source_id),url=safeUrl(post.url),created=cleanDate(post.created_at);
        const matches=typeof post.file==="string"&&post.file.trim()?(byBase.get(basename(post.file).toLowerCase())||[]):[];
        // Bundle cover files are never re-imported as screenshot tiles, even
        // when their post is a duplicate or the filename is ambiguous.
        matches.forEach(e=>{e.used=true;});
        const entry=matches.length===1?matches[0]:null;
        const hash=entry?.hash||null;
        if(sourceId&&seenSource.has(sourceId)){counts.skippedDuplicate++;continue;}
        if(hash&&seenHash.has(hash)){counts.skippedDuplicate++;if(sourceId)seenSource.add(sourceId);continue;}
        const existingBySource=sourceId?work.find(i=>i.source_id===sourceId):null;
        const existingByHash=hash?work.find(i=>i.source_hash===hash):null;
        const existing=existingBySource||existingByHash;
        if(existing){
          if(sourceId)seenSource.add(sourceId);
          if(hash)seenHash.add(hash);
          counts.skippedDuplicate++;
          // Drafts are never touched by a published-grid import.
          if(existing.status!=="published")continue;
          manifestOrder.push(existing.id);
          // A hash match with a different source_id is left alone apart
          // from ordering. For a source match, an exact-grid bundle is
          // authoritative for the published post itself: title, caption,
          // kind, placement and cover update to the manifest (this is how
          // a corrected bundle repairs a misidentified tile), while
          // framing, hidden state, notes and Idea Bank links stay hers.
          if(existingBySource||!existing.source_id){
            pinRequests.push({item:existing,pinned:!!post.pinned});
            if(!existing.source_id&&sourceId){existing.source_id=sourceId;counts.linked++;}
            counts.metadata+=setIfMissing(existing,"source_url",url);
            counts.metadata+=setIfMissing(existing,"source_created_at",created);
            if(typeof post.on_grid==="boolean"&&existing.on_grid!==post.on_grid){existing.on_grid=post.on_grid;counts.metadata++;}
            if(exactGrid&&existingBySource){
              let touched=false;
              const title=postTitle(post,entry);
              if(title&&existing.title!==title){existing.title=title;touched=true;}
              if(typeof post.caption==="string"&&existing.caption!==post.caption.slice(0,10000)){existing.caption=post.caption.slice(0,10000);touched=true;}
              const kind=kindOf(post.kind);
              if(kind&&existing.kind!==kind){existing.kind=kind;touched=true;}
              if(entry&&hash&&existing.source_hash!==hash){coverUpdates.push({item:existing,entry});existing.source_hash=hash;touched=true;}
              if(touched)counts.updated++;
            }else{
              counts.metadata+=setIfMissing(existing,"source_hash",hash);
            }
          }
          continue;
        }
        if(matches.length>1){counts.ambiguous++;continue;}
        if(!entry){counts.missing++;continue;}
        const item=blank(postTitle(post,entry),"published");
        item.kind=kindOf(post.kind);
        item.caption=typeof post.caption==="string"?post.caption.slice(0,10000):null;
        item.source_id=sourceId;item.source_url=url;item.source_created_at=created;
        if(typeof post.on_grid==="boolean")item.on_grid=post.on_grid;
        item.source_hash=hash;item.imported_at=new Date().toISOString();
        newBundle.push({item,entry});
        manifestOrder.push(item.id);
        pinRequests.push({item,pinned:!!post.pinned});
        if(sourceId)seenSource.add(sourceId);
        if(hash)seenHash.add(hash);
      }
    }
    // Images with no manifest (or not named by it) are covers/screenshots:
    // one published reference tile each, titled from the filename, in
    // selection order. Screenshots are not sliced into grid tiles.
    for(const entry of entries){
      if(entry.used)continue;
      if(entry.hash&&(existingHashes.has(entry.hash)||seenHash.has(entry.hash))){counts.skippedDuplicate++;continue;}
      const item=blank(titleFromName(entry.file.name),"published");
      item.kind="photo";item.source_hash=entry.hash;item.imported_at=new Date().toISOString();
      newShots.push({item,entry});
      if(entry.hash)seenHash.add(entry.hash);
    }
    const newOnes=[...newBundle,...newShots,...coverUpdates];
    if(work.length+newBundle.length+newShots.length>max)throw Error("Import would exceed 250 covers ("+work.length+" in this plan + "+(newBundle.length+newShots.length)+" new). Nothing was imported.");
    let uploaded=0;
    try{
      for(const {item,entry} of newOnes){item.cover=await upload(entry.file,token,"Uploading cover "+(uploaded+1)+" of "+newOnes.length+" to your private storage…");uploaded++;}
    }catch(e){throw Error("Import stopped while uploading cover "+(uploaded+1)+" of "+newOnes.length+" ("+(e.message||e)+"). Nothing was added to this plan. Check your connection and import the same .zip again; duplicates are skipped.");}
    if(newOnes.length)note("All "+newOnes.length+" covers uploaded. Saving the plan…",false,true);
    if(token!==serial)throw Error("Session changed.");
    const pins=applyPins([...work,...newOnes.map(x=>x.item)],pinRequests,beforePinned);
    let finalItems,orderRefreshed=false;
    if(posts&&(refreshOrder||exactGrid)){
      // Drafts keep their relative order at the front; published tiles named
      // by the manifest follow manifest order; other published tiles keep
      // their relative order after them; new reference tiles go last.
      const byId=new Map([...work,...newBundle.map(x=>x.item)].map(i=>[i.id,i]));
      const orderedIds=[...new Set(manifestOrder)];
      const orderedSet=new Set(orderedIds);
      finalItems=[
        ...work.filter(i=>i.status==="draft"),
        ...orderedIds.map(id=>byId.get(id)).filter(Boolean),
        ...work.filter(i=>i.status!=="draft"&&!orderedSet.has(i.id)),
        ...newShots.map(x=>x.item)
      ];
      orderRefreshed=finalItems.map(i=>i.id).join()!==[...originalIds,...newOnes.map(x=>x.item.id)].join();
    }else{
      // Append after everything already directed; existing order untouched.
      finalItems=[...work,...newOnes.map(x=>x.item)];
    }
    const changed=newOnes.length>0||backfill.count>0||counts.linked>0||counts.metadata>0||counts.updated>0||pins.changed>0||orderRefreshed;
    if(changed)await save(finalItems,null,token);
    if(token===serial&&newOnes.length)selected=newOnes[0].item.id;
    const parts=[];
    if(posts)parts.push("Imported "+newBundle.length+" bundle post"+(newBundle.length===1?"":"s")+(newShots.length?" and "+newShots.length+" reference tile"+(newShots.length===1?"":"s"):"")+".");
    else parts.push("Imported "+newShots.length+" cover/screenshot tile"+(newShots.length===1?"":"s")+".");
    if(counts.skippedDuplicate)parts.push("Skipped "+counts.skippedDuplicate+" duplicate"+(counts.skippedDuplicate===1?"":"s")+" already in this plan.");
    if(counts.missing)parts.push("Skipped "+counts.missing+" post"+(counts.missing===1?"":"s")+" with no matching cover file selected.");
    if(counts.ambiguous)parts.push("Skipped "+counts.ambiguous+" post"+(counts.ambiguous===1?"":"s")+" whose cover filename matched more than one selected file.");
    if(unsupported)parts.push("Ignored "+unsupported+" unsupported file"+(unsupported===1?"":"s")+".");
    if(counts.updated)parts.push("Updated "+counts.updated+" existing post"+(counts.updated===1?"":"s")+" to match the corrected grid (cover, title, caption, placement).");
    if(counts.linked)parts.push("Linked "+counts.linked+" existing cover"+(counts.linked===1?"":"s")+" to its source post.");
    if(pins.changed)parts.push("Updated "+pins.changed+" pin"+(pins.changed===1?"":"s")+" to match the manifest.");
    if(pins.capped)parts.push(pins.capped+" manifest pin"+(pins.capped===1?" was":"s were")+" left unpinned (maximum three pins).");
    if(posts&&(refreshOrder||exactGrid))parts.push(orderRefreshed?"Published order refreshed to the exact Instagram grid order; drafts sit under the pins.":"Published order already matched the exact Instagram grid.");
    if(backfill.count)parts.push("Stored content hashes for "+backfill.count+" existing cover"+(backfill.count===1?"":"s")+" so future imports can recognise them.");
    if(backfill.tooMany)parts.push("Existing covers without stored hashes were not checked this time (too many to fetch).");
    return parts.join(" ");
  }
  function addFiles(status){inputFiles(true,files=>run(async t=>{
    const p=plan();if(!p)throw Error("Start a plan first, from the menu.");
    const entries=await prepareEntries(files.filter(isImageFile));
    if(t!==serial)throw Error("Session changed.");
    const work=structuredClone(p.items);
    const backfill=await backfillHashes(work,entries,t);
    if(t!==serial)throw Error("Session changed.");
    const known=new Set(work.map(i=>i.source_hash).filter(Boolean));
    const seen=new Set(),newOnes=[];let skipped=0;
    for(const entry of entries){
      if(entry.hash&&(known.has(entry.hash)||seen.has(entry.hash))){skipped++;continue;}
      const item=blank(titleFromName(entry.file.name),status);
      item.kind="photo";item.source_hash=entry.hash;item.imported_at=new Date().toISOString();
      newOnes.push({item,entry});
      if(entry.hash)seen.add(entry.hash);
    }
    if(work.length+newOnes.length>max)throw Error("A plan can hold up to 250 covers. Nothing was imported.");
    let uploaded=0;
    try{for(const {item,entry} of newOnes){item.cover=await upload(entry.file,t,"Uploading cover "+(uploaded+1)+" of "+newOnes.length+"…");uploaded++;}}
    catch(e){throw Error("Upload stopped at cover "+(uploaded+1)+" of "+newOnes.length+" ("+(e.message||e)+"). Nothing was added. Try again; duplicates are skipped.");}
    if(t!==serial)throw Error("Session changed.");
    // Selection order is preserved: drafts go before the existing sequence,
    // published covers after it, exactly as before.
    if(newOnes.length||backfill.count)await save(status==="published"?[...work,...newOnes.map(x=>x.item)]:[...newOnes.map(x=>x.item),...work],null,t);
    if(t===serial&&newOnes.length)selected=newOnes[0].item.id;
    return "Imported "+newOnes.length+" "+status+" cover"+(newOnes.length===1?"":"s")+", skipped "+skipped+" duplicate"+(skipped===1?"":"s")+"."+(backfill.count?" Stored content hashes for "+backfill.count+" existing cover"+(backfill.count===1?"":"s")+".":"")+(backfill.tooMany?" Existing covers without stored hashes were not checked this time (too many to fetch).":"");
  }));}
  function ideaImport(idea){if(!idea)return;const item=blank(idea.title);item.idea_id=idea.id;selected=item.id;mutate(a=>a.unshift(item));}
  function toggle(item,key){mutate(a=>{const i=a.find(x=>x.id===item.id);if(key==="pinned"&&!i.pinned&&a.filter(x=>x.pinned).length>=maxPins)throw Error("Unpin another cover first (maximum three pins).");i[key]=!i[key];});}
  function field(parent,label,node){const l=el("label","fd-field");l.append(el("span",null,label),node);parent.append(l);return node;}
  function selectOptions(values,value){const s=el("select");for(const [v,label] of values){const o=el("option",null,label);o.value=v;s.append(o);}s.value=value;s.disabled=busy;return s;}
  const fmtDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?"":d.toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});};
  function sourceInfo(parent,item){
    if(item.status!=="published")return;
    if(!item.source_url&&!item.source_created_at&&!item.imported_at&&!item.source_id)return;
    const box=el("div","fd-source");
    const url=safeUrl(item.source_url);
    if(url){const line=el("p");line.append(el("span",null,"Source: "));const a=el("a",null,url);a.href=url;a.target="_blank";a.rel="noopener noreferrer";line.append(a);box.append(line);}
    const dates=[item.source_created_at?"Posted "+fmtDate(item.source_created_at):"",item.imported_at?"Imported "+fmtDate(item.imported_at):""].filter(Boolean).join(" · ");
    if(dates)box.append(el("p",null,dates));
    if(item.source_id)box.append(el("p",null,"Source ID: "+item.source_id));
    parent.append(box);
  }
  function editor(parent,item){
    parent.append(el("h3","fd-heading","Direct this post"));
    // Essentials first; everything else tucks into "More details" so the
    // card never opens as a wall of fields (Jaycie, 2026-12-28).
    const picker=el("input","fd-cover-picker");picker.type="file";picker.accept="image/*";picker.disabled=busy;picker.setAttribute("aria-label",item.cover?"Replace reel cover":"Add reel cover");picker.onchange=()=>{const file=picker.files?.[0];picker.value="";if(file)run(t=>replaceCover(file,item,t));};
    const coverField=field(parent,item.cover?"Replace cover":"Add cover",picker);const uploadStatus=el("p","fd-upload-status"+(error?" fd-error":""),busy?"Working…":message);uploadStatus.setAttribute("aria-live","polite");parent.append(uploadStatus);
    const title=el("input");title.value=item.title||"";title.maxLength=150;field(parent,"Working title",title);
    const more=el("details","fd-fold");more.append(el("summary",null,"More details"));
    const status=field(more,"Stage",selectOptions([["draft","Draft"],["published","Published (reference)"]],item.status));
    const kind=field(more,"Format",selectOptions([["reel","Reel"],["photo","Photo"],["carousel","Carousel"]],item.kind));
    const placement=field(parent,"Placement",selectOptions([["grid","Main grid + Reels tab"],["reels","Reels tab only"]],onGrid(item)?"grid":"reels"));
    const syncPlacement=()=>{placement.disabled=busy||kind.value!=="reel";if(kind.value!=="reel")placement.value="grid";};
    kind.onchange=syncPlacement;syncPlacement();
    const linked=field(more,"Idea Bank",selectOptions([["","No linked idea"],...ideaList().map(x=>[x.id,x.title])],item.idea_id||""));
    const cap=el("textarea");cap.rows=5;cap.value=caption(item);field(parent,"Caption",cap);
    linked.onchange=()=>{const a=ideaList().find(x=>x.id===linked.value);cap.value=a?caption({idea_id:a.id,caption:null}):"";};
    const noteText=el("textarea");noteText.rows=2;noteText.value=item.notes||"";field(more,"Creative notes / Ren handoff",noteText);
    sourceInfo(more,item);
    more.append(el("p","fd-muted","Save applies text, framing and placement. Pin, hide and reorder affect this preview only, never your Instagram."));
    parent.append(more);
    const controls=el("div","fd-controls");
    controls.append(btn("Save",()=>mutate(a=>{const i=a.find(x=>x.id===item.id);Object.assign(i,{title:title.value.trim()||"Untitled",status:status.value,kind:kind.value,on_grid:kind.value==="reel"?placement.value==="grid":true,idea_id:linked.value||null,caption:cap.value===caption({idea_id:linked.value,caption:null})?null:cap.value,x:framing?framing.x:Number(i.x??50),y:framing?framing.y:Number(i.y??50),zoom:framing?framing.zoom:Number(i.zoom??100),notes:noteText.value});}),"fd-primary"),btn("Copy caption",async()=>{try{await navigator.clipboard.writeText(cap.value);note("Caption copied.");}catch{cap.select();note("Select and copy the caption.",true);}}));
    parent.append(controls);
    const arrangeFold=el("details","fd-fold");arrangeFold.append(el("summary",null,"Arrange or remove"));
    const arrangeRow=el("div","fd-controls");arrangeRow.append(btn("← Earlier",()=>step(item,-1)),btn("Later →",()=>step(item,1)),btn("Remove this cover",()=>{if(confirm("Remove this cover from Feed Director only? Your Instagram post is not touched.")){selected=null;sheet=false;mutate(a=>a.splice(a.findIndex(x=>x.id===item.id),1));}}));
    arrangeFold.append(arrangeRow);parent.append(arrangeFold);
  }
  function exportPlan(){const p=plan();const source=i=>({source_id:i.source_id||null,source_url:i.source_url||null,source_created_at:i.source_created_at||null,source_hash:i.source_hash||null,imported_at:i.imported_at||null});const data={name:p.name,preview_order:visible(p.items).map(i=>({title:i.title,stage:i.status,format:i.kind,placement:i.kind==="reel"?(onGrid(i)?"main grid + reels tab":"reels tab only"):"main grid",pinned:i.pinned,caption:caption(i),notes:i.notes||"",...source(i)})),hidden:p.items.filter(i=>i.hidden).map(i=>({title:i.title,notes:i.notes||"",...source(i)}))};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=el("a");a.href=u;a.download="feed-plan.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);note("Plan exported. Cover files are not included.");}
  function modeToggle(){
    const wrap=el("div","fd-mode");wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Feed Director mode");
    for(const [value,label] of [["edit","Edit"],["preview","Feed preview"]]){
      const b=btn(label,()=>{mode=value;sheet=false;draw();},"fd-mode-btn"+(mode===value?" fd-mode-active":""));
      b.setAttribute("aria-pressed",String(mode===value));
      wrap.append(b);
    }
    return wrap;
  }
  function renderGrid(p,preview){
    const all=inTab(p.items,tab);
    // One feed, like she plans it: pinned published first, then drafts
    // underneath the pins, then the rest of the published grid in exact
    // Instagram order. Stable sort keeps stored order inside each group.
    const vis=ordered(p.items,tab);
    const wrap=el("div","fd-grid-wrap");
    const build=(items,cls)=>{
    const grid=el("div","fd-grid"+(preview?" fd-grid-preview":"")+(cls?" "+cls:""));
    items.forEach(item=>{
      if(preview){
        // Clean feed only: no marks, no selection, nothing draggable.
        const tile=el("div","fd-tile fd-tile-preview");
        tile.setAttribute("role","img");
        tile.setAttribute("aria-label",item.title||"Feed cover");
        cover(tile,item);
        grid.append(tile);
        return;
      }
      const tile=el("button","fd-tile "+(item.status==="published"?"fd-tile-live":"fd-tile-draft")+(item.id===selected?" fd-selected":""));
      tile.type="button";tile.disabled=busy;
      tile.setAttribute("aria-label",item.title+(item.pinned?", pinned":"")+", "+item.status);
      tile.draggable=!busy;
      cover(tile,item);
      tile.onclick=()=>openSheet(item.id);
      tile.ondragstart=e=>{dragId=item.id;e.dataTransfer.setData("text/plain",item.id);e.dataTransfer.effectAllowed="move";};
      tile.ondragover=e=>{if(dragId){e.preventDefault();e.dataTransfer.dropEffect="move";}};
      tile.ondrop=e=>{e.preventDefault();if(dragId)move(dragId,item.id);dragId=null;};
      tile.ondragend=()=>{dragId=null;};
      // Status lives below the picture, never over it (Jaycie, 2026-12-28).
      const cell=el("div","fd-cell");
      const label=[item.pinned?"Pinned":null,item.status==="published"?"Live":"Draft",item.kind==="reel"?"Reel":item.kind==="carousel"?"Carousel":null].filter(Boolean).join(" · ");
      cell.append(tile,el("span","fd-cell-label",label));
      grid.append(cell);
    });
    return grid;
    };
    wrap.append(build(vis));
    if(!all.length)wrap.append(el("p","fd-empty",tab==="reels"?"No reels yet. Every reel shows here, including reels also on the main grid.":"Build the visual sequence with your real covers."));
    return wrap;
  }
  // Profile tabs, like Instagram: main grid first, Reels beside it.
  function profileTabs(p){
    const wrap=el("div","fd-tabs");wrap.setAttribute("role","tablist");wrap.setAttribute("aria-label","Feed sections");
    for(const [value,label] of [["grid","Grid"],["reels","Reels"]]){
      const n=value==="grid"?inTab(p.items,value).filter(i=>i.status!=="draft").length:inTab(p.items,value).length;
      const b=btn(label+" · "+n,()=>{tab=value;draw();},"fd-tab"+(tab===value?" fd-tab-active":""));
      b.setAttribute("role","tab");b.setAttribute("aria-selected",String(tab===value));
      wrap.append(b);
    }
    return wrap;
  }
  // Shoot Book pattern: tap a card, its own focused sheet opens over the
  // grid (back button, title, meta, cover, prev/next, fields), edit there,
  // close returns to the exact grid position. No scrolling to an editor.
  function openSheet(itemId){selected=itemId;sheet=true;sheetScroll=window.scrollY;draw();}
  function closeSheet(){sheet=false;draw();window.scrollTo(0,sheetScroll);}

  // Framing controls sit by the picture, Shoot Book style: horizontal,
  // vertical and zoom repaint the cover live (sheet + grid tile behind),
  // drag on the picture pans, Save persists. Nothing over the artwork.
  function framingControls(frame,item){
    framing={x:clamp(item.x??50,0,100),y:clamp(item.y??50,0,100),zoom:clamp(item.zoom??100,100,250)};
    const box=el("div","fd-frame-controls");
    const sliders={};
    function paint(){
      const im=frame.querySelector("img");if(im)paintCover(im,framing);
      const tile=root()?.querySelector(".fd-tile.fd-selected img");if(tile)paintCover(tile,framing);
      for(const k of ["x","y","zoom"])if(sliders[k])sliders[k].value=framing[k];
    }
    for(const [key,label,min,max] of [["x","Horizontal",0,100],["y","Vertical",0,100],["zoom","Zoom",100,250]]){
      const row=el("label","fd-frame-row");
      const slider=el("input");slider.type="range";slider.min=min;slider.max=max;slider.value=framing[key];slider.disabled=busy;
      slider.setAttribute("aria-label",label+" framing");
      slider.oninput=()=>{framing[key]=Number(slider.value);paint();};
      sliders[key]=slider;
      row.append(el("span",null,label),slider);
      if(key==="zoom"){
        const out=btn("−",()=>{framing.zoom=clamp(framing.zoom-10,100,250);paint();},"fd-zoom-btn");out.setAttribute("aria-label","Zoom out");
        const inn=btn("+",()=>{framing.zoom=clamp(framing.zoom+10,100,250);paint();},"fd-zoom-btn");inn.setAttribute("aria-label","Zoom in");
        row.append(out,inn);
      }
      box.append(row);
    }
    const reset=btn("Reset framing",()=>{framing={x:50,y:50,zoom:100};paint();},"fd-frame-reset");
    box.append(reset);
    // Drag on the picture to pan, like Shoot Book adjustImageFit.
    let start=null;
    frame.style.touchAction="none";frame.style.cursor="grab";
    frame.onpointerdown=e=>{start=[e.clientX,e.clientY,framing.x,framing.y];frame.setPointerCapture?.(e.pointerId);};
    frame.onpointermove=e=>{if(!start)return;framing.x=clamp(Math.round(start[2]-(e.clientX-start[0])/2),0,100);framing.y=clamp(Math.round(start[3]-(e.clientY-start[1])/2),0,100);paint();};
    frame.onpointerup=frame.onpointercancel=()=>{start=null;};
    paint();
    return box;
  }
  function renderSheet(p,item){
    const list=ordered(p.items,tab),idx=list.findIndex(x=>x.id===item.id);
    const overlay=el("div","fd-sheet");overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label",item.title||"Direct this post");
    const wrap=el("div","fd-sheet-wrap");
    const back=btn("← Back to "+(tab==="reels"?"Reels":"grid"),closeSheet,"fd-back");
    wrap.append(back);
    wrap.append(el("h2","fd-sheet-title",item.title||"Untitled"));
    const meta=[item.pinned?"Pinned":null,item.status==="published"?"Live":"Draft",item.kind==="reel"?"Reel":item.kind==="carousel"?"Carousel":"Photo",item.kind==="reel"?(onGrid(item)?"Main grid + Reels":"Reels only"):"Main grid",idx>=0?(idx+1)+" of "+list.length:null].filter(Boolean).join(" · ");
    wrap.append(el("p","fd-sheet-meta",meta));
    const frame=el("div","fd-sheet-frame");cover(frame,item);wrap.append(frame);
    wrap.append(framingControls(frame,item));
    const flip=el("div","fd-flip");
    const prev=btn("‹ Prev",()=>{if(list[idx-1])openSheet(list[idx-1].id);},"fd-flip-btn");prev.disabled=busy||idx<=0;
    const next=btn("Next ›",()=>{if(list[idx+1])openSheet(list[idx+1].id);},"fd-flip-btn");next.disabled=busy||idx<0||idx>=list.length-1;
    flip.append(prev,el("span","fd-flip-count",idx>=0?(idx+1)+" of "+list.length:""),next);
    wrap.append(flip);
    // Pin/hide live right here on the card, never a scroll away.
    const quick=el("div","fd-controls fd-quick");
    quick.append(btn(item.pinned?"Unpin":"Pin to top of grid",()=>toggle(item,"pinned")),btn(item.hidden?"Restore to grid":"Hide from grid",()=>toggle(item,"hidden")));
    wrap.append(quick);
    const status=el("p","fd-status"+(error?" fd-error":""),busy?"Working…":message);status.setAttribute("aria-live","polite");wrap.append(status);
    editor(wrap,item);
    overlay.append(wrap);
    overlay.onkeydown=e=>{if(e.key==="Escape"&&!busy)closeSheet();};
    return overlay;
  }
  // A real, visible file input the finger lands on directly. Dynamically
  // created off-screen inputs and mixed image/* + .json accept lists are
  // unreliable in iOS Safari/PWA and failed silently; never again.
  function fileButton(label,accept,multiple,cls){
    const wrap=el("label","fd-file-btn "+(cls||""));
    const input=el("input","fd-file-input");input.type="file";input.accept=accept;input.multiple=multiple;input.disabled=busy;
    input.setAttribute("aria-label",label);
    input.onchange=()=>{
      const files=Array.from(input.files||[]);input.value="";
      if(!files.length){note("No files came through from the picker, so nothing was imported. Tap “Import the .zip bundle” and choose the .zip file in Files.",true,true);return;}
      let fold=wrap.closest?.("details");while(fold){fold.setAttribute("open","");fold=fold.parentElement?.closest?.("details");}
      note("Got "+files.map(f=>f.name).join(", ")+". Starting import…",false,true);
      run(t=>importFiles(files,t));
    };
    input.oncancel=()=>note("File picker closed with nothing selected. Nothing was imported.",false,true);
    wrap.append(el("span",null,label),input);
    return wrap;
  }
  function importSection(){
    const section=el("details","fd-import fd-fold");
    section.append(el("summary","fd-import-label","Import your Instagram grid"));
    section.append(el("p","fd-import-help","Choose the bundle .zip itself; it opens here, no unzipping. Drafts stay untouched, duplicates are skipped."));
    const status=el("p","fd-import-status"+(error?" fd-error":""),busy?"Working…":(message||"Nothing imported yet this session."));
    status.setAttribute("aria-live","polite");
    section.append(status);
    const checkLabel=el("label","fd-check");
    const check=el("input");check.type="checkbox";check.checked=refreshOrder;check.disabled=busy;
    check.onchange=()=>{refreshOrder=check.checked;};
    checkLabel.append(check,el("span",null,"Refresh published order to bundle order (a corrected exact-grid bundle does this automatically; drafts sit under the pins)"));
    section.append(checkLabel);
    const controls=el("div","fd-controls");
    controls.append(
      fileButton("Import the .zip bundle",".zip,application/zip,application/x-zip-compressed",false,"fd-primary"),
      fileButton("Or select manifest + covers / screenshots",".json,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,application/json,image/jpeg,image/png,image/webp,image/gif",true)
    );
    section.append(controls);
    section.append(el("p","fd-import-help","A screenshot on its own becomes one reference tile, never sliced."));
    const details=el("details","fd-manifest");
    details.append(el("summary",null,"Manifest format"));
    details.append(el("pre",null,JSON.stringify({source:"instagram",username:"yourhandle",exported_at:"2026-12-28T00:00:00Z",posts:[{source_id:"post-id",url:"https://www.instagram.com/p/example/",created_at:"2026-12-01T00:00:00Z",kind:"reel",caption:"Caption text",title:"Working title",pinned:false,file:"covers/example.jpg"}]},null,2)));
    section.append(details);
    return section;
  }
  function draw(){const r=root();if(!r||!active())return;r.replaceChildren();
    const p=plan();
    if(mode==="preview"&&loaded&&p){
      const bar=el("div","fd-preview-bar");
      bar.append(el("strong","fd-preview-name","Feed preview"),modeToggle());
      r.append(bar,profileTabs(p),renderGrid(p,true));
      return;
    }
    // Pictures first. Every control lives in one quiet menu; the saved
    // plan's name is never the headline of the experience.
    const hdr=el("header","fd-header");hdr.append(el("h2","fd-title","Feed Director"));
    const menu=el("details","fd-fold fd-menu");menu.append(el("summary",null,"Menu"));
    const menuBody=el("div","fd-menu-body");
    if(p)menuBody.append(modeToggle());
    const tools=el("div","fd-controls fd-planbar");
    if(plans.length){const s=selectOptions(plans.map(x=>[x.id,x.name]),current);s.setAttribute("aria-label","Saved plans");s.onchange=()=>{current=s.value;selected=null;sheet=false;draw();};tools.append(el("span","fd-menu-label","Saved plans"),s);}
    tools.append(btn("Refresh",load));
    const planRow=el("div","fd-controls");planRow.append(btn("Start a new plan",()=>newPlan(false)));if(p)planRow.append(btn("Copy this plan",()=>newPlan(true)),btn("Export a copy",exportPlan));
    menuBody.append(tools,planRow);
    if(p){
      const addFold=el("details","fd-fold");addFold.append(el("summary",null,"Add covers"));
      const add=el("div","fd-controls fd-add");
      add.append(btn("Add covers already posted",()=>addFiles("published")),btn("Add draft covers",()=>addFiles("draft")));
      const used=new Set(p.items.map(x=>x.idea_id));const choice=selectOptions([["","Choose an Idea Bank entry…"],...ideaList().filter(i=>!used.has(i.id)).map(i=>[i.id,i.title])],"");choice.setAttribute("aria-label","Choose Idea Bank entry");add.append(choice,btn("Add idea",()=>ideaImport(ideaList().find(i=>i.id===choice.value))));
      addFold.append(add);menuBody.append(addFold,importSection());
    }
    menu.append(menuBody);hdr.append(menu);r.append(hdr);
    if(busy||message){const status=el("p","fd-status"+(error?" fd-error":""),busy?"Working…":message);status.setAttribute("aria-live","polite");r.append(status);}
    if(!loaded){if(!busy)r.append(btn("Retry",load));return;}
    if(!p){r.append(el("p","fd-empty","Open the menu to start a plan."));return;}
    const stage=el("div","fd-stage");r.append(stage);
    stage.append(profileTabs(p));
    stage.append(renderGrid(p,false));
    const hidden=p.items.filter(i=>i.hidden);if(hidden.length){const rail=el("div","fd-hidden");rail.append(el("h3","fd-heading","Hidden from preview"));hidden.forEach(i=>rail.append(btn(i.title+" · restore",()=>toggle(i,"hidden"))));stage.append(rail);}
    const item=sheet?p.items.find(x=>x.id===selected):null;
    document.body.style.overflow=item?"hidden":"";
    if(item){const overlay=renderSheet(p,item);r.append(overlay);overlay.querySelector(".fd-back")?.focus({preventScroll:true});}
  }
  window.HabitatFeedDirector={reset,addIdea:async idea=>{if(!authorized())throw Error("Sign in as the owner first.");if(owner!==user.id||!loaded)await load();const p=plan();if(!p)throw Error("Start a plan in Feed Director first, then add this idea.");if(p.items.some(i=>i.idea_id===idea.id)){selected=p.items.find(i=>i.idea_id===idea.id).id;sheet=true;return;}ideaImport(idea);},render:function(){if(!authorized()){reset();return;}if(owner!==user.id||!loaded){if(!busy)load();return;}if(!root().children.length)draw();}};
})();
