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
