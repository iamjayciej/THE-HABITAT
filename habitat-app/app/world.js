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
 footer.hidden=key==="home";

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

/* Spatial journeys: a temporary, public-art-only camera over the existing authorized navigation.
   Source selection is captured before the normal tab handler. No access checks are bypassed;
   the journey starts only after the destination has actually opened. */
(function(){
"use strict";
const menu=document.getElementById("departmentMenu"),app=document.getElementById("appView");
if(!menu||!app)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let pending=null,previous=null,flight=null,arrival=null,serial=0;
const selected=()=>menu.querySelector(".tab[data-tab][aria-selected=true]")?.dataset.tab||null;
const parent=k=>k&&k.startsWith("residence-")?"residence":k==="residence"?"home":null;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function stop(){if(flight){flight.remove();flight=null;}if(arrival){arrival.cancel();arrival=null;}}
function capture(e){
 const b=e.target.closest(".world-hotspot[data-home-target]");pending=null;
 if(!b||app.hidden||reduced.matches||typeof user==="undefined"||!user)return;
 const map=b.closest(".world-map"),scene=map?.closest(".world-scene"),img=map?.querySelector(".world-art");
 const target=document.getElementById("tabbtn-"+b.dataset.homeTarget);
 if(!scene||!img?.naturalWidth||!target||target.hidden)return;
 const m=map.getBoundingClientRect(),s=scene.getBoundingClientRect(),r=b.getBoundingClientRect();
 if(!m.width||!m.height||!s.width||!s.height)return;
 const source=selected(),width=innerWidth,height=innerHeight,wide=img.naturalWidth>img.naturalHeight;
 if(source!=="home"&&source!=="residence")return;
 // All source imagery is the already-rendered static estate or Residence illustration.
 const url=new URL(img.currentSrc||img.src,location.href);
 if(url.origin!==location.origin||!/(?:estate|residence)(?:-wide)?\.webp$/.test(url.pathname))return;
 const end=[r.left+r.width/2,r.top+r.height/2];
 const origin=source==="home"?[m.left+m.width*.49,m.top+m.height*(wide?.53:.42)]:[m.left+m.width*.5,m.top+m.height*(wide?.86:.87)];
 pending={uid:user.id,source,key:b.dataset.homeTarget,url:url.href,m:{left:m.left,top:m.top,width:m.width,height:m.height},s:{left:s.left,top:s.top,width:s.width,height:s.height},origin,end,width,height,at:performance.now()};
}
function fly(p){
 if(reduced.matches||typeof Element.prototype.animate!=="function")return;
 const id=++serial,wrap=document.createElement("div"),clip=document.createElement("div"),camera=document.createElement("div"),art=document.createElement("img");
 wrap.className="habitat-journey";wrap.setAttribute("aria-hidden","true");wrap.inert=true;
 clip.className="habitat-journey-clip";clip.style.cssText="left:"+p.s.left+"px;top:"+p.s.top+"px;width:"+p.s.width+"px;height:"+p.s.height+"px";
 camera.className="habitat-journey-camera";camera.style.cssText="width:"+p.width+"px;height:"+p.height+"px;left:"+(-p.s.left)+"px;top:"+(-p.s.top)+"px;transform-origin:"+p.end[0]+"px "+p.end[1]+"px";
 art.alt="";art.src=p.url;art.style.cssText="left:"+p.m.left+"px;top:"+p.m.top+"px;width:"+p.m.width+"px;height:"+p.m.height+"px";
 camera.append(art);clip.append(camera);wrap.append(clip);
 const [sx,sy]=p.origin,[ex,ey]=p.end,dx=ex-sx,dy=ey-sy;
 const bend=p.source==="home"?Math.min(42,Math.abs(dx)*.24):Math.min(34,Math.abs(dy)*.12);
 function at(t){const q=1-t;return [q*q*sx+2*q*t*(sx+dx*.36)+t*t*ex,q*q*sy+2*q*t*(sy+dy*.78+bend)+t*t*ey];}
 // Render a short dotted gold trace and the same Pulse character, not a new mascot.
 for(let i=1;i<17;i++){const t=i/17,[x,y]=at(t),dot=document.createElement("i");dot.className="habitat-journey-spark";dot.style.left=x+"px";dot.style.top=y+"px";camera.append(dot);dot.animate([{opacity:0,transform:"translate(-50%,-50%) scale(.4)"},{opacity:1,offset:.3,transform:"translate(-50%,-50%) scale(1)"},{opacity:.22,transform:"translate(-50%,-50%) scale(.7)"}],{duration:400,delay:t*420,fill:"both"});}
 const guide=document.createElement("div");guide.className="habitat-journey-guide";
 const existing=document.querySelector("#pulseCreature .pulse-bug");
 if(existing){
  const svg=existing.cloneNode(true),renames=new Map();
  svg.querySelectorAll("[id]").forEach(n=>{const old=n.id,next="journey-"+id+"-"+old;renames.set(old,next);n.id=next;});
  svg.querySelectorAll("*").forEach(n=>Array.from(n.attributes).forEach(a=>{let v=a.value;renames.forEach((next,old)=>{v=v.replaceAll("url(#"+old+")","url(#"+next+")");});if(v!==a.value)n.setAttribute(a.name,v);}));
  guide.append(svg);
 }
 camera.append(guide);document.body.append(wrap);flight=wrap;
 const frames=Array.from({length:19},(_,i)=>{const t=i/18,[x,y]=at(t);return {offset:t,transform:"translate("+x+"px,"+(y-16-Math.sin(t*Math.PI)*14)+"px) translate(-50%,-50%) scale("+(1-.16*t)+")"};});
 guide.animate(frames,{duration:520,fill:"both",easing:"ease-in-out"});
 const zoom=1.55,tx=clamp((p.width*.5-ex)*.58,-p.width*.18,p.width*.18),ty=clamp((p.height*.48-ey)*.45,-p.height*.13,p.height*.13);
 camera.animate([{transform:"scale(1)"},{transform:"scale(1)",offset:.52},{transform:"translate("+tx+"px,"+ty+"px) scale("+zoom+")"}],{duration:900,easing:"ease-in-out",fill:"both"});
 const anim=wrap.animate([{opacity:1},{opacity:1,offset:.61},{opacity:0}],{duration:920,fill:"both",easing:"ease-in-out"});
 anim.onfinish=anim.oncancel=()=>{wrap.remove();if(flight===wrap)flight=null;};
 // Cleanup even on a browser interruption; no persistent scene or focus trap.
 setTimeout(()=>{wrap.remove();if(flight===wrap)flight=null;},1100);
}
function sync(){
 const next=selected();
 if(app.hidden||typeof user==="undefined"||!user){previous=null;pending=null;stop();return;}
 if(!next||next===previous)return;
 const from=previous;previous=next;stop();
 const p=pending;pending=null;
 if(p&&p.key===next&&p.source===from&&p.uid===user.id&&performance.now()-p.at<700&&!reduced.matches){fly(p);return;}
 const panel=document.getElementById("tab-"+next);
 if(!from||!panel||reduced.matches||typeof panel.animate!=="function")return;
 const entering=parent(next)===from,returning=parent(from)===next||next==="home";
 if(entering||returning)arrival=panel.animate([{opacity:.72,transform:entering?"scale(.985)":"scale(1.015)"},{opacity:1,transform:"scale(1)"}],{duration:310,easing:"ease-out"});
}
document.addEventListener("click",capture,true);
new MutationObserver(sync).observe(menu,{subtree:true,attributes:true,attributeFilter:["aria-selected"]});
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:["hidden"]});
window.addEventListener("resize",()=>{pending=null;stop();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){pending=null;stop();}});
reduced.addEventListener?.("change",()=>{if(reduced.matches){pending=null;stop();}});
sync();
})();

(function(){var img=document.querySelector("#tab-residence .world-art");if(img&&window.HABITAT_RESIDENCE_TALL)img.src=window.HABITAT_RESIDENCE_TALL;})();
(function(){var map=document.querySelector("#tab-residence .world-map");if(!map)return;for(var i=0;i<14;i++){var f=document.createElement("span");f.className="residence-firefly";f.style.left=(8+Math.random()*84)+"%";f.style.top=(48+Math.random()*48)+"%";f.style.animationDelay=(Math.random()*6)+"s";map.appendChild(f);}map.addEventListener("click",function(e){var b=e.target.closest(".world-hotspot");if(!b)return;map.classList.add("zooming");setTimeout(function(){map.classList.remove("zooming")},1150);},true);})();
(function(){document.addEventListener("click",function(e){var b=e.target.closest(".world-hotspot[data-home-target]");if(!b)return;var map=b.closest(".world-map");if(!map)return;var x=b.style.getPropertyValue("--x")||"50%",y=b.style.getPropertyValue("--y")||"50%";var art=map.querySelector(".world-art");if(art)art.style.transformOrigin=x+" "+y;map.classList.add("zooming");var p=document.createElement("span");p.className="pulse-guide";p.style.left="50%";p.style.top="92%";map.appendChild(p);requestAnimationFrame(function(){p.style.left=x;p.style.top=y;});setTimeout(function(){map.classList.remove("zooming");p.remove();},1150);},true);})();
(function(){var modes={"residence-health-wellness":"Personal Care","residence-bayou-blend":"Nourishment","residence-home-management":"Residence","residence-personal-routines":"Recovery","music":"Creative Companion","storyboard":"Creative Companion","callsheets":"Concierge","credentials":"Concierge"};function mode(){var h=location.hash.replace("#","");document.body.dataset.pulseMode=modes[h]||"Groundskeeper";}addEventListener("hashchange",mode);mode();
var hour=new Date().getHours();document.body.dataset.estateTime=hour<6?"night":hour<9?"dawn":hour<17?"day":hour<20?"golden":"night";
fetch("https://api.open-meteo.com/v1/forecast?latitude=29.95&longitude=-90.07&current=weather_code").then(function(r){return r.json()}).then(function(d){var c=d.current.weather_code;document.body.dataset.estateWeather=c>=61&&c<=82?"rain":c>=95?"storm":c===45||c===48?"fog":"clear";}).catch(function(){document.body.dataset.estateWeather="clear";});})();
(function(){var c=document.getElementById("pulseCount"),p=document.getElementById("pulseCompanion");if(!c||!p)return;function check(){if(!c.hidden&&parseInt(c.textContent)>0){p.classList.add("pulse-attention");setTimeout(function(){p.classList.remove("pulse-attention")},4200);}}new MutationObserver(check).observe(c,{childList:true,attributes:true});setTimeout(check,2500);})();
(function(){var p=document.getElementById("pulseCompanion"),b=document.getElementById("pulseBubble"),m=document.getElementById("pulseMessage"),x=document.getElementById("pulseClose");if(!p||!b||!m)return;var obs=new MutationObserver(function(){if(p.classList.contains("pulse-attention")){b.hidden=false;if(!m.textContent)m.textContent="Something needs your attention.";}});obs.observe(p,{attributes:true,attributeFilter:["class"]});if(x)x.addEventListener("click",function(){p.classList.remove("pulse-attention");b.hidden=true;});})();
(function(){if(sessionStorage.getItem("pulseGreeted"))return;sessionStorage.setItem("pulseGreeted","1");var p=document.getElementById("pulseCompanion"),b=document.getElementById("pulseBubble"),m=document.getElementById("pulseMessage");if(!p||!b||!m)return;setTimeout(function(){var h=new Date().getHours();m.textContent=h<12?"Morning, Jaycie. Grounds are quiet.":h<18?"Afternoon, Jaycie. I have the grounds.":"Evening, Jaycie. Estate is settling in.";b.hidden=false;p.classList.add("pulse-attention");setTimeout(function(){p.classList.remove("pulse-attention");b.hidden=true;},4200);},1800);})();
(function(){var p=document.getElementById("pulseCompanion"),b=document.getElementById("pulseBubble");if(!p||!b)return;new MutationObserver(function(){if(!p.classList.contains("pulse-attention"))setTimeout(function(){if(!p.classList.contains("pulse-attention"))b.hidden=true;},850);}).observe(p,{attributes:true,attributeFilter:["class"]});})();
(function(){var p=document.getElementById("pulseCompanion"),b=document.getElementById("pulseBubble");if(!p||!b)return;new MutationObserver(function(){if(p.classList.contains("pulse-attention")){b.hidden=false;b.classList.remove("pulse-fading");}else{setTimeout(function(){b.classList.add("pulse-fading");setTimeout(function(){b.hidden=true;b.classList.remove("pulse-fading");},520);},900);}}).observe(p,{attributes:true,attributeFilter:["class"]});})();
(function(){var p=document.getElementById("pulseCompanion"),b=document.getElementById("pulseBubble"),m=document.getElementById("pulseMessage"),c=document.getElementById("pulseCount");if(!p)return;setTimeout(function(){var n=c?parseInt(c.textContent)||0:0;if(n>0){if(m&&!m.textContent)m.textContent="You have "+n+" reminders waiting. Want to look together?";if(b)b.hidden=false;p.classList.add("pulse-attention");setTimeout(function(){p.classList.remove("pulse-attention");},4200);}},9000);})();
(function(){var p=document.getElementById("pulseCompanion");if(!p)return;var done=sessionStorage.getItem("pulseShown");new MutationObserver(function(){if(p.classList.contains("pulse-attention")){if(done)p.classList.remove("pulse-attention");else{done="1";sessionStorage.setItem("pulseShown","1");}}}).observe(p,{attributes:true,attributeFilter:["class"]});})();
