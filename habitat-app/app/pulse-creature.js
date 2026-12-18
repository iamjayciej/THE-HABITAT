/* Pulse: ambient, private, authenticated companion. Existing Pulse panel owns all reminder mutations. */
(function(){
"use strict";
var app=document.getElementById("appView"), p=document.getElementById("pulseCompanion");
if(!app||!p)return;
var workspace=document.getElementById("workspaceNavigation"),scrollTimer=0;
var creature=document.getElementById("pulseCreature"),bubble=document.getElementById("pulseBubble"),msg=document.getElementById("pulseMessage"),count=document.getElementById("pulseCount"),sound=document.getElementById("pulseSound");
var owner=null,inbox=null,prefs=null,seen=null,schedule=null,calendarCheck=0,calendarSoonState=null,calendarPending=false,last=0,pending=false,epoch=0,audio=null,enabled=false;
function uid(){return typeof user!=="undefined"&&user&&user.id||null;}
function blocked(){return !!document.querySelector(".overlay:not([hidden]),.viewer:not([hidden]),#departmentMenu:not([hidden])");}
function quiet(){
 var t;try{t=new Intl.DateTimeFormat("en-GB",{timeZone:prefs&&prefs.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());}catch(_){t=new Date().toTimeString().slice(0,5);}
 var s=String(prefs&&prefs.quiet_start||"22:00").slice(0,5),e=String(prefs&&prefs.quiet_end||"07:00").slice(0,5);
 return s===e?false:s<e?t>=s&&t<e:t>=s||t<e;
}
var pendingWelcomeSound=0,welcome=true,hiddenAt=0,flightTimer=0,volume=.65;try{volume=Number(localStorage.getItem('pulse-volume')||.65);}catch(_){}var approachTimer=0,lastApproach=0,autoOpen=false,queued=false,readyAt=0;
function close(){clearTimeout(flightTimer);p.classList.remove('pulse-welcome');clearTimeout(approachTimer);approachTimer=0;autoOpen=false;bubble.hidden=true;p.classList.remove("pulse-attention");creature.setAttribute("aria-expanded","false");}
function greet(){if(!welcome||p.hidden||document.hidden||blocked()||!bubble.hidden||p.dataset.scrolling||Date.now()<readyAt)return;welcome=false;queued=false;lastApproach=Date.now();p.classList.add('pulse-welcome');flightTimer=setTimeout(function(){if(p.hidden||document.hidden||blocked()){close();return;}autoOpen=true;bubble.hidden=false;creature.setAttribute('aria-expanded','true');render();if(enabled&&audio&&audio.state==='running')chime('arrival');else{try{if(localStorage.getItem('pulse-audio')!=='off'&&!quiet())pendingWelcomeSound=Date.now();}catch(_){}}approachTimer=setTimeout(close,6500);},850);}
function approach(){if(!queued||p.hidden||document.hidden||blocked()||quiet()||!bubble.hidden||p.dataset.scrolling||Date.now()<readyAt||Date.now()-lastApproach<120000)return;queued=false;lastApproach=Date.now();autoOpen=true;p.classList.add("pulse-attention");bubble.hidden=false;creature.setAttribute("aria-expanded","true");render();approachTimer=setTimeout(function(){if(autoOpen)close();},8500);}
function reset(id){pendingWelcomeSound=0;owner=id;epoch++;welcome=!!id;queued=false;lastApproach=0;readyAt=Date.now()+3500;last=0;pending=false;inbox=null;prefs=null;seen=null;schedule=null;calendarCheck=0;calendarSoonState=null;calendarPending=false;enabled=false;count.hidden=true;count.textContent="";msg.textContent="";sound.textContent="Enable soft chime";sound.setAttribute("aria-pressed","false");if(audio){audio.close().catch(function(){});audio=null;}close();}
function context(){
 var route=location.hash.slice(1).toLowerCase();
 if(/health|wellness|fitness|care|symptom/.test(route))return "How are you feeling today? We can check your reminders together.";
 if(/residence|household|bayou|family|binder|dollhouse/.test(route))return "I'm here while you take care of things at home.";
 if(/creative|shoot|music|production|idea/.test(route))return "Ready when you are. Let's make a little room for creating.";
 if(/discovery|casting|opportunit|talent|credential/.test(route))return "Let's see what needs your attention.";
 return quiet()?"I'm keeping things quiet for now. I'm here if you need me.":"Hey! I'm right here if you need a hand.";
}
function render(){
 if(schedule&&typeof hcPulseCache!=="undefined"&&(!hcPulseCache||hcPulseCache.value!==schedule)){schedule=null;calendarCheck=0;calendarSoonState=null;}
 var due=inbox?inbox.length:0,soon=typeof hcPulseEventSoon==="function"&&hcPulseEventSoon(schedule,Date.now()),n=due+Number(soon&&!calendarPending),rest=quiet();
 if(schedule){if(calendarSoonState===false&&soon&&!calendarPending){queued=true;chime();}calendarSoonState=soon;}
 var label=n>99?"99+":String(n);count.hidden=!n;if(count.textContent!==label)count.textContent=label;
 var mood=!bubble.hidden?"Listening":rest?"Resting":n?"Reminding":"Ambient";if(p.dataset.mood!==mood)p.dataset.mood=mood;
 var aria=n?"Talk to Pulse, "+due+" reminders"+(soon?", calendar event soon":""):"Talk to Pulse";if(creature.getAttribute("aria-label")!==aria)creature.setAttribute("aria-label",aria);
 if(!bubble.hidden){var message=p.classList.contains('pulse-welcome')?('Hey! Welcome home. '+(n?'You have '+n+' things awaiting your attention.':'Make yourself at home.')):soon?"Something on your calendar starts in the next 30 minutes. Want to take a look?":due?("You have "+due+(due===1?" reminder":" reminders")+" waiting. Want to look together?"):inbox===null?"I'm checking your reminders. You can open Pulse whenever you're ready.":context();if(msg.textContent!==message)msg.textContent=message;}
}
function chime(kind,preview){if(!volume||!enabled||!audio||audio.state!=="running"||document.hidden||(!preview&&(quiet()||blocked()&&kind!=='success')))return;var now=audio.currentTime;(kind==='arrival'?[523.25,659.25,783.99]:kind==='success'?[523.25,659.25,783.99,1046.5]:[587.33,880,587.33]).forEach(function(f,i){var o=audio.createOscillator(),g=audio.createGain(),t=now+i*.19;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,.15*volume),t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.55);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.57);});}
async function refresh(force){
 var id=uid(),generation=epoch;
 if(!id||id!==owner||app.hidden||document.hidden||blocked()||pending||(!force&&Date.now()-last<60000)||typeof db==="undefined"||!db)return;
 pending=true;last=Date.now();
 if(typeof hcPulseSnapshot==="function"&&(force||Date.now()-calendarCheck>=300000)){calendarCheck=Date.now();hcPulseSnapshot(false).then(function(s){if(uid()!==id||epoch!==generation)return;schedule=s;render();}).catch(function(){});}
 try{var r=await db.rpc("free_will_list");if(uid()!==id||owner!==id||epoch!==generation||r.error||!r.data||!Array.isArray(r.data.inbox))return;
 var first=seen===null;var next=r.data.inbox.map(function(x){return String(x.id);}),newItem=seen&&next.some(function(x){return !seen.has(x);});inbox=next;calendarPending=r.data.inbox.some(function(x){return x.kind==="source_reminder"&&String(x.source_key||"").startsWith("calendar:");});prefs=r.data.preferences||null;seen=new Set(next);if(newItem||(first&&next.length)){queued=true;if(newItem)chime();}render();
 }catch(_){}finally{if(epoch===generation)pending=false;}
}
var celebrationTimer=0;
window.habitatPulseSensory={
 settings:function(){return {enabled:enabled,volume:volume};},
 volume:function(v){volume=Math.max(0,Math.min(1,Number(v)||0));try{localStorage.setItem('pulse-volume',String(volume));}catch(_){}},
 enable:async function(on){if(!on){pendingWelcomeSound=0;enabled=false;try{localStorage.setItem('pulse-audio','off');}catch(_){}return false;}try{var Audio=window.AudioContext||window.webkitAudioContext;audio=audio||new Audio();await audio.resume();enabled=audio.state==='running';if(enabled)localStorage.setItem('pulse-audio','on');return enabled;}catch(_){return false;}},
 preview:async function(kind){if(await this.enable(true))chime(kind,true);return enabled;},
 celebrate:function(){if(!uid())return;var avatar=document.querySelector('.pulse-room-hero [data-fw-avatar]');var target=avatar&&avatar.getClientRects().length?avatar:p;target.classList.remove('pulse-success');void target.offsetWidth;target.classList.add('pulse-success');clearTimeout(celebrationTimer);celebrationTimer=setTimeout(function(){target.classList.remove('pulse-success');},2800);chime('success');}
};
function unlockPulseAudio(){try{if(!uid()||localStorage.getItem('pulse-audio')==='off')return;if(!enabled||!audio||audio.state!=='running')window.habitatPulseSensory.enable(true).then(function(ok){if(ok){sound.textContent="Soft chime on · turn off";sound.setAttribute("aria-pressed","true");if(pendingWelcomeSound&&!document.hidden&&Date.now()-pendingWelcomeSound<15000){pendingWelcomeSound=0;chime('arrival');}}});}catch(_){}}
document.addEventListener('pointerdown',unlockPulseAudio,{passive:true});document.addEventListener('touchend',unlockPulseAudio,{passive:true});document.addEventListener('keydown',unlockPulseAudio);
function syncPlacement(){var placement=workspace&&!workspace.hidden&&!app.hidden?"workspace":"world";if(p.dataset.placement!==placement)p.dataset.placement=placement;}
function settleScroll(){scrollTimer=0;if(p.dataset.scrolling==="true")delete p.dataset.scrolling;}
function onViewportMotion(){if(p.hidden)return;if(p.dataset.scrolling!=="true")p.dataset.scrolling="true";if(scrollTimer)clearTimeout(scrollTimer);scrollTimer=setTimeout(settleScroll,200);}
function sync(){
 syncPlacement();var id=uid();if(id!==owner)reset(id);
 var hide=!id||app.hidden||blocked();
 if(hide&&!bubble.hidden)close();
 if(p.hidden!==hide)p.hidden=hide;
 if(!hide){render();refresh(false);greet();approach();}
}
creature.addEventListener("click",function(){if(!uid()||blocked())return;if(bubble.hidden){close();var target=document.getElementById('habitatFreeWill');if(target)target.click();return;}if(!bubble.hidden){if(autoOpen){clearTimeout(approachTimer);autoOpen=false;p.classList.remove("pulse-attention");return;}close();render();return;}bubble.hidden=false;creature.setAttribute("aria-expanded","true");render();refresh(true);});
document.getElementById("pulseClose").addEventListener("click",function(event){close();render();if(event.detail===0)creature.focus({preventScroll:true});else if(document.activeElement)document.activeElement.blur();});
document.getElementById("pulseOpen").addEventListener("click",function(){close();render();var button=document.getElementById("habitatFreeWill");if(button)button.click();});
sound.addEventListener("click",async function(){
 var id=uid(),generation=epoch;
 if(enabled){pendingWelcomeSound=0;enabled=false;try{localStorage.setItem('pulse-audio','off');}catch(_){}sound.textContent="Enable soft chime";sound.setAttribute("aria-pressed","false");return;}
 try{var Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error("Unavailable");audio=audio||new Audio();await audio.resume();if(uid()!==id||epoch!==generation)return;enabled=audio.state==="running";sound.textContent=enabled?"Soft chime on · turn off":"Enable soft chime";sound.setAttribute("aria-pressed",String(enabled));if(enabled){try{localStorage.setItem('pulse-audio','on');}catch(_){}chime('arrival',true);}}catch(_){sound.textContent="Chime unavailable on this device";}
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!bubble.hidden){e.preventDefault();close();render();creature.focus();}});
window.addEventListener("hashchange",function(){close();readyAt=Date.now()+1800;if(scrollTimer)clearTimeout(scrollTimer);settleScroll();sync();});
window.addEventListener("scroll",onViewportMotion,{passive:true});
window.addEventListener("resize",onViewportMotion,{passive:true});
if(window.visualViewport){window.visualViewport.addEventListener("scroll",onViewportMotion,{passive:true});window.visualViewport.addEventListener("resize",onViewportMotion,{passive:true});}
if(workspace)new MutationObserver(syncPlacement).observe(workspace,{attributes:true,attributeFilter:["hidden"]});
document.addEventListener('visibilitychange',function(){if(document.hidden){pendingWelcomeSound=0;hiddenAt=Date.now();close();}else{if(hiddenAt&&Date.now()-hiddenAt>=900000){welcome=true;readyAt=Date.now()+1200;}sync();}});
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:["hidden"]});
document.querySelectorAll(".overlay,.viewer").forEach(function(o){new MutationObserver(sync).observe(o,{attributes:true,attributeFilter:["hidden"]});});
setInterval(sync,1000);sync();
})();
