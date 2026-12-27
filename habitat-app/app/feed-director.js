/* Feed Director — private preview, never posts to Instagram. */
(function(){
  "use strict";
  const bucket="feed-director-covers", max=250;
  let owner=null, plans=[], current=null, selected=null, busy=false, loaded=false, message="", error=false, urls=new Map(), serial=0, dragId=null;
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
  function reset(){serial++;owner=null;plans=[];current=null;selected=null;loaded=false;busy=false;urls.clear();message="";error=false;const r=root();if(r)r.replaceChildren();}
  function note(msg,err=false){message=msg;error=err;const nodes=root()?.querySelectorAll(".fd-status,.fd-upload-status")||[];nodes.forEach(n=>{n.textContent=msg;n.classList.toggle("fd-error",err);});}
  function assert(r){if(r.error)throw r.error;return r.data;}
  const visible=items=>items.filter(x=>!x.hidden).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
  function blank(title,status="draft"){return {id:id(),title,status,kind:"reel",pinned:false,hidden:false,cover:null,x:50,y:50,idea_id:null,caption:null};}
  async function run(fn){if(busy||!active())return;const token=serial;busy=true;const controls=Array.from(root().querySelectorAll("button,select,input[type=file]")).filter(x=>!x.disabled);controls.forEach(x=>x.disabled=true);note("Working…");let ok=false;try{await fn(token);ok=true;if(token===serial)note("Saved privately.");}catch(e){if(token===serial)note(e.message||String(e),true);}finally{if(token===serial){busy=false;if(ok)draw();else controls.forEach(x=>x.disabled=false);}}}
  async function load(){if(!authorized())return reset();if(owner!==user.id){reset();owner=user.id;}if(busy)return;const token=serial;busy=true;draw();try{
    const rows=assert(await db.from("feed_plans").select("*").order("created_at"));if(token!==serial)return;plans=rows||[];current=plans.some(p=>p.id===current)?current:(plans[0]?.id||null);loaded=true;message="";error=false;
  }catch(e){if(token===serial){note("Could not load Feed Director: "+e.message,true);}}finally{if(token===serial){busy=false;draw();}}}
  async function save(items,name,token){const p=plan();if(!p||token!==serial)return;const row=assert(await db.from("feed_plans").update({items,name:name||p.name,updated_at:new Date().toISOString()}).eq("id",p.id).eq("updated_at",p.updated_at).select().maybeSingle());if(!row)throw Error("This plan changed on another device. Refresh plans before editing again.");if(token===serial){plans=plans.map(x=>x.id===p.id?row:x);}}
  async function create(name,items,token){const row=assert(await db.from("feed_plans").insert({owner_id:owner,name:name.trim().slice(0,100),items}).select().single());if(token===serial){plans.push(row);current=row.id;selected=null;}}
  function newPlan(duplicate){const p=plan();const name=prompt(duplicate?"Name this alternate direction":"Name your feed plan",duplicate?p.name+" — alternate":"My feed direction");if(!name?.trim())return;run(t=>create(name,duplicate?p.items:[],t));}
  function mutate(fn){run(t=>{const copy=structuredClone(plan().items);fn(copy);if(copy.length>max)throw Error("A plan can hold up to 250 covers.");return save(copy,null,t);});}
  function move(from,to){if(from===to)return;mutate(a=>{const f=a.findIndex(i=>i.id===from),s=a.findIndex(i=>i.id===to);if(f<0||s<0||a[f].pinned!==a[s].pinned)return;const [v]=a.splice(f,1);a.splice(s,0,v);});}
  function step(item,dir){const a=visible(plan().items).filter(x=>!!x.pinned===!!item.pinned),i=a.findIndex(x=>x.id===item.id);if(a[i+dir])move(item.id,a[i+dir].id);}
  async function urlFor(path){const saved=urls.get(path);if(saved&&saved.expires>Date.now())return saved.url;const token=serial;const d=assert(await db.storage.from(bucket).createSignedUrl(path,900));if(token!==serial)return "";urls.set(path,{url:d.signedUrl,expires:Date.now()+840000});return d.signedUrl;}
  function cover(tile,item){if(!item.cover){tile.append(el("span","fd-placeholder",item.title||"Cover pending"));return;}
    const im=el("img");im.alt=item.title||"Feed cover";im.style.objectPosition=(Number(item.x??50))+"% "+(Number(item.y??50))+"%";im.loading="lazy";im.onerror=()=>{if(im.isConnected){im.remove();tile.append(el("span","fd-placeholder","Cover unavailable — tap to replace"));}};tile.append(im);
    urlFor(item.cover).then(u=>{if(u&&im.isConnected)im.src=u;}).catch(()=>{if(im.isConnected){im.remove();tile.append(el("span","fd-placeholder","Cover unavailable"));}});
  }
  function inputFiles(multiple,fn){const input=el("input");input.type="file";input.accept="image/*";input.multiple=multiple;input.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";document.body.append(input);input.onchange=()=>{const files=Array.from(input.files||[]);input.remove();if(files.length)fn(files);};input.oncancel=()=>input.remove();input.click();}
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
  async function upload(file,token){if(token!==serial)throw Error("Session changed.");note("Preparing "+(file.name||"cover")+"…");const data=await compatibleImage(file);if(token!==serial)throw Error("Session changed.");const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[data.type];const path=owner+"/"+id()+"."+ext;note("Uploading cover…");assert(await db.storage.from(bucket).upload(path,data,{contentType:data.type,upsert:false}));return path;}
  async function replaceCover(file,item,token){
    const planId=plan().id,targetId=item.id,path=await upload(file,token);
    if(token!==serial||!active())throw Error("Session changed. Please retry.");
    // Patch only the selected tile, keeping the latest captions, arrangement, and other covers intact.
    for(let attempt=0;attempt<3;attempt++){
      const latest=assert(await db.from("feed_plans").select("*").eq("id",planId).single());
      if(token!==serial||!active())throw Error("Session changed. Please retry.");
      const a=structuredClone(latest.items),target=a.find(x=>x.id===targetId);
      if(!target)throw Error("That post is no longer in this direction.");
      if((target.cover||null)!==(item.cover||null))throw Error("This reel's cover changed elsewhere. Refresh Feed Director and retry.");
      target.cover=path;note("Saving cover for "+target.title+"…");
      const row=assert(await db.from("feed_plans").update({items:a,updated_at:new Date().toISOString()}).eq("id",planId).eq("updated_at",latest.updated_at).select().maybeSingle());
      if(row){if(token===serial){plans=plans.map(x=>x.id===row.id?row:x);selected=targetId;}return;}
    }
    throw Error("The feed was updated elsewhere while saving. Refresh and try again.");
  }
  function addFiles(status){inputFiles(true,files=>run(async t=>{const p=plan();if(p.items.length+files.length>max)throw Error("A plan can hold up to 250 covers.");const a=[];for(const f of files){const item=blank(f.name.replace(/\.[^.]+$/,""),status);item.kind="photo";item.cover=await upload(f,t);a.push(item);}await save(status==="published"?p.items.concat(a):a.concat(p.items),null,t);if(t===serial)selected=a[0]?.id;}));}
  function ideaImport(idea){if(!idea)return;const item=blank(idea.title);item.idea_id=idea.id;selected=item.id;mutate(a=>a.unshift(item));}
  function toggle(item,key){mutate(a=>{const i=a.find(x=>x.id===item.id);if(key==="pinned"&&!i.pinned&&a.filter(x=>x.pinned).length>=3)throw Error("Unpin another cover first (maximum three pins).");i[key]=!i[key];});}
  function field(parent,label,node){const l=el("label","fd-field");l.append(el("span",null,label),node);parent.append(l);return node;}
  function selectOptions(values,value){const s=el("select");for(const [v,label] of values){const o=el("option",null,label);o.value=v;s.append(o);}s.value=value;s.disabled=busy;return s;}
  function editor(parent,item){
    parent.append(el("h3","fd-heading","Post direction"),el("p","fd-cover-title",item.title||"Untitled"));
    const picker=el("input","fd-cover-picker");picker.type="file";picker.accept="image/*";picker.disabled=busy;picker.setAttribute("aria-label",item.cover?"Replace reel cover":"Add reel cover");picker.onchange=()=>{const file=picker.files?.[0];picker.value="";if(file)run(t=>replaceCover(file,item,t));};
    const coverField=field(parent,item.cover?"Replace cover":"Add cover",picker);const uploadStatus=el("p","fd-upload-status"+(error?" fd-error":""),busy?"Working…":message);uploadStatus.setAttribute("aria-live","polite");parent.append(uploadStatus);
    const title=el("input");title.value=item.title||"";title.maxLength=150;field(parent,"Working title",title);
    const status=field(parent,"Stage",selectOptions([["draft","Draft"],["published","Published (reference)"]],item.status));
    const kind=field(parent,"Format",selectOptions([["reel","Reel"],["photo","Photo"],["carousel","Carousel"]],item.kind));
    const linked=field(parent,"Idea Bank",selectOptions([["","No linked idea"],...ideaList().map(x=>[x.id,x.title])],item.idea_id||""));
    const cap=el("textarea");cap.rows=8;cap.value=caption(item);field(parent,"Caption (editable override)",cap);
    linked.onchange=()=>{const a=ideaList().find(x=>x.id===linked.value);cap.value=a?caption({idea_id:a.id,caption:null}):"";};
    const fit=el("div","fd-fit");for(const [key,label] of [["x","Horizontal framing"],["y","Vertical framing"]]){const slider=el("input");slider.type="range";slider.min=0;slider.max=100;slider.value=item[key]??50;slider.dataset.position=key;field(fit,label,slider);}parent.append(fit);
    const noteText=el("textarea");noteText.rows=2;noteText.value=item.notes||"";field(parent,"Creative notes / Ren handoff",noteText);
    const controls=el("div","fd-controls");
    controls.append(btn("Save direction",()=>mutate(a=>{const i=a.find(x=>x.id===item.id);Object.assign(i,{title:title.value.trim()||"Untitled",status:status.value,kind:kind.value,idea_id:linked.value||null,caption:cap.value===caption({idea_id:linked.value,caption:null})?null:cap.value,x:Number(fit.querySelector('[data-position="x"]').value),y:Number(fit.querySelector('[data-position="y"]').value),notes:noteText.value});}),"fd-primary"),btn("Copy caption",async()=>{try{await navigator.clipboard.writeText(cap.value);note("Caption copied.");}catch{cap.select();note("Select and copy the caption.",true);}}));
    parent.append(controls);
    const arrangement=el("div","fd-controls");arrangement.append(btn(item.pinned?"Unpin":"Pin",()=>toggle(item,"pinned")),btn(item.hidden?"Restore":"Hide in preview",()=>toggle(item,"hidden")),btn("← Earlier",()=>step(item,-1)),btn("Later →",()=>step(item,1)),btn("Remove from plan",()=>{if(confirm("Remove this reference from this plan only?")){selected=null;mutate(a=>a.splice(a.findIndex(x=>x.id===item.id),1));}}));parent.append(arrangement);
    parent.append(el("p","fd-muted","Only Save direction changes text and framing. Pin, hide and reorder affect this preview only."));
  }
  function exportPlan(){const p=plan();const data={name:p.name,preview_order:visible(p.items).map(i=>({title:i.title,stage:i.status,format:i.kind,pinned:i.pinned,caption:caption(i),notes:i.notes||""})),hidden:p.items.filter(i=>i.hidden).map(i=>({title:i.title,notes:i.notes||""}))};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=el("a");a.href=u;a.download="feed-direction.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);note("Direction exported. Cover files are not included.");}
  function draw(){const r=root();if(!r||!active())return;r.replaceChildren();
    const hdr=el("header","fd-header");const h=el("div");h.append(el("p","fd-kicker","CREATIVE STUDIO / JAYCIE J"),el("h2","fd-title","Feed Director"));hdr.append(h,el("p","fd-muted","Private preview · nothing is published"));r.append(hdr);
    const tools=el("div","fd-controls fd-planbar");const p=plan();
    if(plans.length){const s=selectOptions(plans.map(x=>[x.id,x.name]),current);s.setAttribute("aria-label","Feed direction");s.onchange=()=>{current=s.value;selected=null;draw();};tools.append(s);}
    tools.append(btn("+ New direction",()=>newPlan(false)),btn("Refresh",load));if(p)tools.append(btn("Duplicate direction",()=>newPlan(true)),btn("Export for Ren",exportPlan));r.append(tools);
    const status=el("p","fd-status"+(error?" fd-error":""),busy?"Working…":message);status.setAttribute("aria-live","polite");r.append(status);
    if(!loaded){if(!busy)r.append(btn("Retry",load));return;}
    if(!p){r.append(el("p","fd-empty","Create a private feed direction to begin arranging your covers."));return;}
    const add=el("div","fd-controls fd-add");
    add.append(btn("Add published covers",()=>addFiles("published")),btn("Add draft covers",()=>addFiles("draft")));
    const used=new Set(p.items.map(x=>x.idea_id));const choice=selectOptions([["","Choose an Idea Bank entry…"],...ideaList().filter(i=>!used.has(i.id)).map(i=>[i.id,i.title])],"");choice.setAttribute("aria-label","Choose Idea Bank entry");add.append(choice,btn("Add idea",()=>ideaImport(ideaList().find(i=>i.id===choice.value))));r.append(add);
    const split=el("div","fd-layout"),stage=el("div","fd-stage"),sidebar=el("aside","fd-sidebar");split.append(stage,sidebar);r.append(split);
    const vis=visible(p.items);const counts=el("div","fd-counts");counts.append(el("strong",null,p.name),el("span",null,vis.length+" visible · "+p.items.filter(i=>i.status==="draft"&&!i.hidden).length+" drafts"));stage.append(counts);
    const grid=el("div","fd-grid");stage.append(grid);
    vis.forEach(item=>{const tile=el("button","fd-tile"+(item.id===selected?" fd-selected":""));tile.type="button";tile.disabled=busy;tile.setAttribute("aria-label",item.title+(item.pinned?", pinned":"")+", "+item.status);tile.draggable=!busy;cover(tile,item);const marks=el("span","fd-marks");if(item.pinned)marks.append(el("span",null,"PIN"));if(item.status==="draft")marks.append(el("span",null,"DRAFT"));if(item.kind==="reel")marks.append(el("span",null,"REEL"));tile.append(marks);tile.onclick=()=>{selected=item.id;draw();};tile.ondragstart=e=>{dragId=item.id;e.dataTransfer.setData("text/plain",item.id);e.dataTransfer.effectAllowed="move";};tile.ondragover=e=>{if(dragId){e.preventDefault();e.dataTransfer.dropEffect="move";}};tile.ondrop=e=>{e.preventDefault();if(dragId)move(dragId,item.id);dragId=null;};tile.ondragend=()=>{dragId=null;};grid.append(tile);});
    if(!vis.length)grid.append(el("p","fd-empty","Build the visual sequence with your real covers."));
    const hidden=p.items.filter(i=>i.hidden);if(hidden.length){const rail=el("div","fd-hidden");rail.append(el("h3","fd-heading","Hidden from preview"));hidden.forEach(i=>rail.append(btn(i.title+" · restore",()=>toggle(i,"hidden"))));stage.append(rail);}
    const item=p.items.find(x=>x.id===selected);if(item)editor(sidebar,item);else {sidebar.append(el("h3","fd-heading","Direct the sequence"),el("p","fd-muted","Select a cover to adjust its caption, framing, pin or visibility. Drag within a pin group or use the movement controls."),el("p","fd-muted","Import published images manually in grid order. Alternate directions remain independent."));}
  }
  window.HabitatFeedDirector={reset,render:function(){if(!authorized()){reset();return;}if(owner!==user.id||!loaded){if(!busy)load();return;}if(!root().children.length)draw();}};
})();
