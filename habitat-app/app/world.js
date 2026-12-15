// Direct department entry + shared navigation. Uses existing authorized tab handlers.
(function(){
"use strict";
const app=document.getElementById("appView"),menu=document.getElementById("departmentMenu"),context=document.getElementById("departmentContext"),title=document.getElementById("departmentContextTitle"),overview=document.getElementById("departmentOverviewLink"),links=document.getElementById("departmentLocalLinks"),footer=document.getElementById("workspaceNavigation");
if(!app||!menu||!context||!title||!overview||!links||!footer)return;
const groups=[
 {name:"Creative Studio",entry:"storyboard",keys:["storyboard","ideabank","music","callsheets","equipment"],local:true},
 {name:"Talent & Representation",entry:"credentials",keys:["credentials","press","brands","partnerships"],local:true},
 {name:"Discovery",entry:"casting",keys:["casting","resources"],local:true},
 {name:"The Residence",entry:"residence",keys:["residence","residence-health-wellness","residence-heirloom","residence-bayou-blend","residence-home-management","residence-personal-routines"],local:false}
];
function allowed(key){const t=document.getElementById("tabbtn-"+key);return t&&!t.hidden&&t.style.display!=="none"?t:null;}
function sync(){
 if(typeof user==="undefined"||!user||app.hidden){context.hidden=true;footer.hidden=true;links.replaceChildren();return;}
 const selected=menu.querySelector(".tab[data-tab][aria-selected=true]"),key=selected&&selected.dataset.tab;
 if(!key)return;
 const group=groups.find(g=>g.keys.includes(key)),world=key==="home"||key==="residence";
 footer.hidden=world;
 app.querySelectorAll(".world-bottom button").forEach(b=>{
   const target=b.dataset.homeTarget,active=target===key;
   if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
 context.hidden=!group||world;
 if(context.hidden){links.replaceChildren();return;}
 const entry=allowed(group.entry);
 overview.hidden=key===group.entry||!entry;
 title.hidden=!overview.hidden;
 title.textContent=group.name;
 if(!overview.hidden){overview.textContent="← "+group.name;overview.dataset.homeTarget=group.entry;overview.setAttribute("aria-label","Return to "+group.name+" overview");}else{delete overview.dataset.homeTarget;overview.textContent="";}
 links.hidden=!group.local;
 if(!group.local){links.replaceChildren();return;}
 const visible=group.keys.map(allowed).filter(Boolean);
 const signature=visible.map(t=>t.dataset.tab+":"+(t.dataset.tab===key)).join("|");
 if(links.dataset.signature!==signature||links.childElementCount!==visible.length){
   links.replaceChildren();links.dataset.signature=signature;
   visible.forEach(t=>{const b=document.createElement("button");b.type="button";b.textContent=t.dataset.tab==="callsheets"?"Productions":t.textContent.trim();b.dataset.homeTarget=t.dataset.tab;if(t.dataset.tab===key)b.setAttribute("aria-current","page");links.appendChild(b);});
 }
}
new MutationObserver(sync).observe(menu,{subtree:true,attributes:true,attributeFilter:["aria-selected","hidden","style"]});
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:["hidden"]});
window.addEventListener("popstate",sync);
document.addEventListener("click",function(e){

 if(e.target.closest("[data-world-pulse]")){const pulse=document.getElementById("habitatFreeWill");if(pulse)pulse.click();}
});
sync();
})();

/* Pathways reads only the signed-in user's existing Pulse RPC; nothing is persisted or shared. */
(function(){
"use strict";
const stage=document.getElementById("pathwaysStage"),nodes=document.getElementById("pathwaysNodes"),status=document.getElementById("pathwaysStatus"),detail=document.getElementById("pathwaysDetail"),center=document.getElementById("pathwaysCenter"),horizon=document.getElementById("pathwaysHorizon"),pager=document.getElementById("pathwaysPager"),panel=document.getElementById("tab-explore"),menu=document.getElementById("departmentMenu");
if(!stage||!nodes||!panel||!menu)return;
let mode="orbit",period="today",data=null,token=0,owner=null,selected=0,payload=[];
const positions=[[16,25],[84,25],[16,75],[84,75]];
function current(){return typeof user!=="undefined"&&user&&!panel.hidden&&!document.getElementById("appView").hidden;}
function clear(){token++;data=null;owner=null;selected=0;payload=[];nodes.replaceChildren();detail.replaceChildren();detail.hidden=true;pager.replaceChildren();pager.hidden=true;stage.dataset.occupied="0";status.textContent="";}
function button(parent,label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;parent.appendChild(b);return b;}
function node(label,sub,i,fn){const b=button(nodes,"",fn);b.className="pathways-node";b.style.setProperty("--nx",positions[i][0]+"%");b.style.setProperty("--ny",positions[i][1]+"%");const a=document.createElement("strong"),s=document.createElement("small");a.textContent=label;s.textContent=sub;b.append(a,s);}
function describe(item){detail.replaceChildren();detail.hidden=false;const strong=document.createElement("strong"),p=document.createElement("p");strong.textContent=item.title;p.textContent=item.subtitle;detail.append(strong,p);button(detail,"Open in Pulse",()=>document.getElementById("habitatFreeWill").click());}
function collect(d){
 const out=[],seen=new Set(),zone=d.preferences&&d.preferences.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;
 let now;try{now=new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());}catch(_){now=new Date().toTimeString().slice(0,5);}
 function add(x,state,subtitle,tomorrow){if(!x||!x.title)return;const k=String(x.title).trim().toLowerCase();if(seen.has(k))return;seen.add(k);out.push({title:String(x.title),state,subtitle,category:typeof pulseContext==="function"?pulseContext(x.title).category:"Daily rhythm",tomorrow});}
 (d.active||[]).forEach(x=>add(x,"In progress","Active session",false));(d.inbox||[]).forEach(x=>add(x,"Needs attention","Unresolved reminder",false));
 (d.workflows||[]).filter(x=>x.enabled&&x.daily_time).sort((a,b)=>{const at=a.daily_time.slice(0,5),bt=b.daily_time.slice(0,5);return Number(at<=now)-Number(bt<=now)||at.localeCompare(bt);}).forEach(x=>{const t=x.daily_time.slice(0,5),tom=t<=now;add(x,tom?"Tomorrow":"Today","Daily ritual · "+t,tom);});return out;
}
function paginate(n){pager.replaceChildren();pager.hidden=n<=1;if(n<=1)return;button(pager,"← Previous",()=>{selected=(selected+n-1)%n;paint();});const p=document.createElement("span");p.textContent=(selected+1)+" / "+n;pager.appendChild(p);button(pager,"Next →",()=>{selected=(selected+1)%n;paint();});}
function paint(){
 if(!current()||!data||owner!==user.id)return;
 nodes.replaceChildren();detail.replaceChildren();detail.hidden=true;pager.replaceChildren();pager.hidden=true;stage.dataset.mode=mode;horizon.hidden=mode==="network";
 document.querySelectorAll("[data-pathways-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pathwaysMode===mode)));document.querySelectorAll("[data-pathways-horizon]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pathwaysHorizon===period)));
 payload=collect(data);
 if(mode==="orbit"){const items=payload.filter(x=>period==="today"?!x.tomorrow:period==="ahead"?x.tomorrow:true);center.textContent=period==="today"?"Today":period==="week"?"This week":"Ahead";status.textContent=items.length?items.length+" Pulse activities · "+(period==="today"?"today":period==="ahead"?"next daily occurrence":"current and upcoming"):"No matching Pulse activities yet.";const groups=Math.max(1,Math.ceil(items.length/4));selected=Math.min(selected,groups-1);items.slice(selected*4,selected*4+4).forEach((x,i)=>node(x.title,x.state,i,()=>describe(x)));paginate(groups);}
 else {center.textContent="Pulse rituals";const map=new Map();payload.forEach(x=>{if(!map.has(x.category))map.set(x.category,[]);map.get(x.category).push(x);});const groups=Array.from(map);status.textContent=groups.length?"Connections grouped by Pulse's existing ritual categories.":"No ritual connections yet.";const pages=Math.max(1,Math.ceil(groups.length/4));selected=Math.min(selected,pages-1);groups.slice(selected*4,selected*4+4).forEach(([name,items],i)=>node(name,items.length+" linked "+(items.length===1?"ritual":"rituals"),i,()=>{detail.replaceChildren();detail.hidden=false;const title=document.createElement("strong");title.textContent=name;detail.append(title);items.forEach(x=>{const p=document.createElement("p");p.textContent=x.title+" · "+x.state;detail.append(p);});button(detail,"Open in Pulse",()=>document.getElementById("habitatFreeWill").click());}));paginate(pages);}
stage.dataset.occupied=String(nodes.childElementCount);stage.querySelectorAll("[data-network-branch]").forEach((p,i)=>{p.style.display=i<nodes.childElementCount?"":"none";});
}
async function refresh(){if(!current()){clear();return;}const uid=user.id,id=++token;owner=uid;data=null;nodes.replaceChildren();detail.replaceChildren();detail.hidden=true;pager.replaceChildren();pager.hidden=true;stage.dataset.occupied="0";status.textContent="Loading your Pulse activity…";try{const r=await db.rpc("free_will_list");if(id!==token||!current()||uid!==user.id)return;if(r.error||!r.data)throw Error("Unavailable");data=r.data;paint();}catch(_){if(id===token&&current()&&uid===user.id)status.textContent="Pulse activity unavailable. Try Refresh.";}}
document.querySelectorAll("[data-pathways-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.pathwaysMode;selected=0;stage.dataset.mode=mode;horizon.hidden=mode==="network";document.querySelectorAll("[data-pathways-mode]").forEach(t=>t.setAttribute("aria-pressed",String(t===b)));paint();});
document.querySelectorAll("[data-pathways-horizon]").forEach(b=>b.onclick=()=>{period=b.dataset.pathwaysHorizon;selected=0;paint();});
document.getElementById("pathwaysRefresh").onclick=refresh;
new MutationObserver(()=>{if(current()){mode="orbit";period="today";selected=0;stage.dataset.mode=mode;horizon.hidden=false;refresh();}else clear();}).observe(panel,{attributes:true,attributeFilter:["hidden"]});
new MutationObserver(()=>{if(!current())clear();else refresh();}).observe(document.getElementById("appView"),{attributes:true,attributeFilter:["hidden"]});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&current())refresh();});
if(current())refresh();
})();

/* Shared world journey: visual enhancement only; existing tab handlers retain
   authorization, editor guards, history and data loading. No private assets. */
(function(){
"use strict";
const app=document.getElementById("appView"),menu=document.getElementById("departmentMenu");
if(!app||!menu)return;
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
let previous=null,animation=null;
function selected(){return menu.querySelector(".tab[data-tab][aria-selected=true]")?.dataset.tab||null;}
function parent(key){return key&&key.startsWith("residence-")?"residence":key==="residence"?"home":null;}
function sync(){
 const next=selected();
 if(app.hidden){previous=null;animation?.cancel();return;}
 if(!next||next===previous)return;
 const from=previous;previous=next;
 animation?.cancel();
 const panel=document.getElementById("tab-"+next);
 if(!from||!panel||reduced.matches||typeof panel.animate!=="function")return;
 const entering=parent(next)===from,returning=parent(from)===next||next==="home";
 if(!entering&&!returning)return;
 animation=panel.animate([{opacity:.55,transform:entering?"scale(.975)":"scale(1.025)"},{opacity:1,transform:"scale(1)"}],{duration:420,easing:"cubic-bezier(.2,.7,.2,1)"});
}
new MutationObserver(sync).observe(menu,{subtree:true,attributes:true,attributeFilter:["aria-selected"]});
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:["hidden"]});
sync();
})();

/* Golden journey cue: follows existing authorized destination selection,
   never intercepts navigation or delays editor confirmation. */
(function(){
 const menu=document.getElementById("departmentMenu"),app=document.getElementById("appView");
 if(!menu||!app)return;
 let pending=null;
 document.addEventListener("click",e=>{
  const b=e.target.closest(".world-hotspot[data-home-target]");
  if(!b||app.hidden)return;
  pending={key:b.dataset.homeTarget,at:performance.now()};
 },true);
 new MutationObserver(()=>{
  if(!pending)return;
  const key=menu.querySelector(".tab[data-tab][aria-selected=true]")?.dataset.tab;
  if(key!==pending.key)return;
  const fresh=performance.now()-pending.at<1500;pending=null;
  if(!fresh||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const panel=document.getElementById("tab-"+key);
  if(!panel||panel.hidden)return;
  const cue=document.createElement("div");
  cue.setAttribute("aria-hidden","true");
  cue.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:40;background:radial-gradient(ellipse at 50% 85%,rgba(217,174,86,.28),transparent 65%);";
  document.body.append(cue);
  if(typeof cue.animate!=="function"){cue.remove();return;}
  const a=cue.animate([{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:650,easing:"ease-out"});
  a.onfinish=a.oncancel=()=>cue.remove();
 }).observe(menu,{subtree:true,attributes:true,attributeFilter:["aria-selected"]});
})();
