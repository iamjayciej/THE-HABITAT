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
 footer.querySelectorAll("button").forEach(b=>{
   const target=b.dataset.homeTarget,active=(target==="settings"&&key==="settings")||(target==="residence"&&group&&group.entry==="residence")||(b.hasAttribute("data-world-menu")&&group&&group.entry!=="residence");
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
 if(e.target.closest("[data-world-menu]")){const toggle=document.getElementById("departmentToggle");if(toggle){if(!footer.hidden)window.scrollTo(0,0);toggle.click();}}
 if(e.target.closest("[data-world-pulse]")){const pulse=document.getElementById("habitatFreeWill");if(pulse)pulse.click();}
});
sync();
})();
