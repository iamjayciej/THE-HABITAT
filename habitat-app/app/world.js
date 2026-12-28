// Direct department entry + shared navigation. Uses existing authorized tab handlers.
(function(){
"use strict";
const app=document.getElementById("appView"),menu=document.getElementById("departmentMenu"),context=document.getElementById("departmentContext"),title=document.getElementById("departmentContextTitle"),overview=document.getElementById("departmentOverviewLink"),links=document.getElementById("departmentLocalLinks"),footer=document.getElementById("workspaceNavigation");
if(!app||!menu||!context||!title||!overview||!links||!footer)return;
const groups=[
 {name:"Creative Studio",entry:"storyboard",keys:["storyboard","ideabank","feeddirector","music","callsheets","equipment"],local:true},
 {name:"Talent & Representation",entry:"credentials",keys:["credentials","press","brands","partnerships","casting"],local:true},
 {name:"JAYCIE UNIVERSITY™",entry:"university",keys:["university"],local:false},
 {name:"The Residence",entry:"residence",keys:["residence","residence-health-wellness","residence-heirloom","residence-bayou-blend","residence-home-management","residence-personal-routines","residence-apothecary"],local:false}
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
 const clipped=links.querySelector('[aria-current="page"]');
 if(clipped&&links.childElementCount){const lr=links.getBoundingClientRect(),ar=clipped.getBoundingClientRect();if(ar.left<lr.left||ar.right>lr.right)links.scrollLeft=Math.max(0,links.scrollLeft+(ar.left-lr.left)-(links.clientWidth-clipped.offsetWidth)/2);}
 const signature=visible.map(t=>t.dataset.tab+":"+(t.dataset.tab===key)).join("|");
 if(links.dataset.signature!==signature||links.childElementCount!==visible.length){
   links.replaceChildren();links.dataset.signature=signature;
   visible.forEach(t=>{const b=document.createElement("button");b.type="button";b.textContent=t.dataset.tab==="callsheets"?"Productions":t.textContent.trim();b.dataset.homeTarget=t.dataset.tab;if(t.dataset.tab===key)b.setAttribute("aria-current","page");links.appendChild(b);});
   const active=links.querySelector('[aria-current="page"]');
   if(active){const center=()=>{if(!active.isConnected)return;const lr=links.getBoundingClientRect(),ar=active.getBoundingClientRect();links.scrollLeft=Math.max(0,links.scrollLeft+(ar.left-lr.left)-(links.clientWidth-active.offsetWidth)/2);};requestAnimationFrame(center);setTimeout(center,120);setTimeout(center,450);}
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
function climateClock(){var h=Number(new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour:"numeric",hourCycle:"h23"}).format(new Date()));document.body.dataset.estateTime=h<6?"night":h<9?"dawn":h<17?"day":h<20?"golden":"night";}
function climateWeather(){fetch("https://api.open-meteo.com/v1/forecast?latitude=29.98&longitude=-90.15&current=temperature_2m,precipitation,rain,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m,is_day&temperature_unit=fahrenheit&timezone=America%2FChicago").then(function(r){if(!r.ok)throw Error("weather");return r.json()}).then(function(d){var w=d.current,c=w.weather_code;document.body.dataset.estateRainRate=String(Math.max(0,Number(w.rain)||Number(w.precipitation)||0));document.body.dataset.estateCloud=String(Number(w.cloud_cover)||0);document.body.dataset.estateWeatherCode=String(c);document.body.dataset.estateTemperature=String(Math.round(w.temperature_2m));document.body.dataset.estateWeather=c>=95?"storm":c>=51&&c<=82?"rain":c===45||c===48?"fog":c>=1&&c<=3?"cloudy":"clear";document.body.dataset.estateWind=String(Math.max(0,Number(w.wind_speed_10m)||0));document.body.dataset.estateWindDirection=String(Number(w.wind_direction_10m)||0);document.body.dataset.estateDay=String(w.is_day);}).catch(function(){document.body.dataset.estateWeather="unknown";document.body.dataset.estateWind="0";});}
climateClock();climateWeather();setInterval(climateClock,60000);setInterval(climateWeather,300000);})();
/* Pulse attention and bubble lifecycle are owned exclusively by pulse-creature.js. */

/* Individually anchored portrait garden overlays, mapped to the estate screenshot. */
(function(){var map=document.querySelector("#tab-home .world-map"),art=map&&map.querySelector(".world-art");if(!art)return;var canvas=document.createElement("canvas");canvas.className="estate-plant-motion";canvas.setAttribute("aria-hidden","true");map.appendChild(canvas);var ctx=canvas.getContext("2d"),key="",patches=[],last=0;var regions=[[.41,0,.28,.115],[.305,0,.12,.12],[.84,0,.085,.065],[.365,.108,.19,.085],[.48,.18,.19,.07],[.12,.59,.24,.15],[.62,.60,.25,.13],[.75,.69,.24,.14],[.015,.65,.17,.13],[.68,.82,.21,.075],[.10,.82,.18,.075]];function prepare(){if(!art.naturalWidth||art.naturalWidth>art.naturalHeight)return false;if(key===art.currentSrc)return true;var w=canvas.width=art.naturalWidth,h=canvas.height=art.naturalHeight;patches=regions.map(function(r,i){var x=Math.round(r[0]*w),y=Math.round(r[1]*h),pw=Math.round(r[2]*w),ph=Math.round(r[3]*h),p=document.createElement("canvas");p.width=pw;p.height=ph;var c=p.getContext("2d");c.drawImage(art,x,y,pw,ph,0,0,pw,ph);var d=c.getImageData(0,0,pw,ph);for(var j=0;j<d.data.length;j+=4){var a=d.data[j],b=d.data[j+1],g=d.data[j+2],xx=(j/4)%pw,yy=Math.floor(j/4/pw),green=Math.min((b-a+3)/18,(b-g-2)/18),pink=Math.min((a-b-12)/25,(g-b+3)/15),edge=Math.min(1,xx/12,(pw-1-xx)/12,yy/8,(ph-1-yy)/12);d.data[j+3]=Math.round(255*Math.max(0,Math.min(1,Math.max(green,pink)))*Math.max(0,edge));}c.putImageData(d,0,0);return {p:p,x:x,y:y,w:pw,h:ph,i:i};});key=art.currentSrc;return true;}function frame(t){requestAnimationFrame(frame);if(document.hidden||!map.getClientRects().length||matchMedia("(prefers-reduced-motion: reduce)").matches||art.naturalWidth>art.naturalHeight){canvas.hidden=true;return;}if(t-last<50)return;last=t;try{if(!prepare())return;canvas.hidden=false;ctx.clearRect(0,0,canvas.width,canvas.height);var wind=Number(document.body.dataset.estateWind||0);patches.forEach(function(q){var a=Math.sin(t/(1050+q.i*73)+q.i*1.7)*Math.min(.035,.007+wind*.0008);ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h);ctx.transform(1,0,a,1,0,0);ctx.drawImage(q.p,-q.w/2,-q.h);ctx.restore();});}catch(e){canvas.hidden=true;}}requestAnimationFrame(frame);})();
 
/* Estate climate instrument and organic rainfall */
(function(){var refresh=document.getElementById("habitatRefresh"),map=document.querySelector("#tab-home .world-map");if(!refresh||!map)return;var hud=document.createElement("span");hud.className="estate-climate-hud";hud.setAttribute("aria-live","off");var header=refresh.parentElement;var bar=header.closest(".toprow")||header;bar.appendChild(hud);refresh.style.display="none";function update(){var b=document.body.dataset,weather=b.estateWeather||"unknown",names={rain:"Rain",storm:"Storm",fog:"Fog",cloudy:"Cloudy",clear:"Clear",unknown:"Weather unavailable"};var now=new Date(),tz="America/Chicago",time=new Intl.DateTimeFormat("en-US",{timeZone:tz,hour:"numeric",minute:"2-digit"}).format(now),date=new Intl.DateTimeFormat("en-US",{timeZone:tz,weekday:"long",month:"long",day:"numeric"}).format(now),icons={rain:"☂",storm:"ϟ",fog:"≋",cloudy:"☁",clear:"☀",unknown:"—"};hud.replaceChildren();var icon=document.createElement("span");icon.className="estate-climate-icon";var paths={rain:"<path d=\"M4 16a5 5 0 0 1 1-9 7 7 0 0 1 13 2 3.5 3.5 0 0 1 0 7\"/><path d=\"m8 16-2 4m7-4-2 4m7-4-2 4\"/>",storm:"<path d=\"M4 16a5 5 0 0 1 1-9 7 7 0 0 1 13 2 3.5 3.5 0 0 1 0 7M13 13l-4 5h4l-2 5\"/>",cloudy:"<path d=\"M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8Z\"/>",clear:"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/>",fog:"<path d=\"M5 9a7 7 0 0 1 13 0M3 13h18M5 17h14M8 21h8\"/>"};icon.innerHTML="<svg width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">"+(paths[weather]||"<path d=\"M7 12h10\"/>")+"</svg>";hud.append(icon);function pair(main,sub){var col=document.createElement("span"),top=document.createElement("strong"),bottom=document.createElement("small");top.textContent=main;bottom.textContent=sub;col.append(top,bottom);hud.append(col);}pair(time,date);pair((weather!=="unknown"&&b.estateTemperature?b.estateTemperature+"° · ":"")+(names[weather]||""),"Metairie, Louisiana");}update();setInterval(update,15000);new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:["data-estate-weather","data-estate-temperature"]});var layer=document.createElement("canvas");layer.className="estate-rain-canvas";layer.setAttribute("aria-hidden","true");map.appendChild(layer);var ctx=layer.getContext("2d"),drops=[],w=0,h=0,last=0;function frame(t){requestAnimationFrame(frame);var wet=/^(rain|storm)$/.test(document.body.dataset.estateWeather||"");if(!wet||document.hidden||!map.getClientRects().length||matchMedia("(prefers-reduced-motion: reduce)").matches){if(w)ctx.clearRect(0,0,w,h);last=t;return;}var a=map.clientWidth,b=map.clientHeight;if(a!==w||b!==h){w=layer.width=a;h=layer.height=b;drops=[];}if(!w||!h)return;var dt=Math.min(40,t-last||16);last=t;var rate=Number(document.body.dataset.estateRainRate||0),code=Number(document.body.dataset.estateWeatherCode||0),heavy=code===65||code===82||code>=95,moderate=code===63||code===81,target=Math.round(Math.min(240,Math.max(heavy?155:moderate?90:35,35+rate*22))*Math.max(.65,Math.min(1.5,w*h/300000)));if(drops.length>target)drops.length=target;while(drops.length<target)drops.push({x:Math.random()*w,y:Math.random()*h,z:Math.random()});ctx.clearRect(0,0,w,h);drops.forEach(function(d){var speed=(.25+d.z*.65)*(heavy?1.55:moderate?1.2:1),len=(5+d.z*17)*(heavy?1.5:1),wind=Number(document.body.dataset.estateWind||0),direction=Number(document.body.dataset.estateWindDirection||0)*Math.PI/180,slant=Math.max(-.65,Math.min(.65,Math.sin(direction)*wind/55));d.y+=dt*speed;d.x-=dt*speed*slant;if(d.y>h+25||d.x< -25||d.x>w+25){d.y=-25;d.x=Math.random()*w+15;}ctx.strokeStyle="rgba(224,235,239,"+(.10+d.z*.25)+")";ctx.lineWidth=.45+d.z*.55;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-len*slant,d.y+len);ctx.stroke();});}requestAnimationFrame(frame);})();
