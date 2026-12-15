// Illustration navigation uses existing authenticated tabs, never bypasses access controls.
(function(){
"use strict";
const root=document.getElementById("tab-home"),panel=document.getElementById("worldRoomLinks"),list=document.getElementById("worldRoomNav"),heading=document.getElementById("worldRoomTitle");
if(!root||!panel||!list||!heading)return;
let selected=null;
function close(restore){panel.hidden=true;list.replaceChildren();root.querySelectorAll("[data-world-group]").forEach(b=>b.setAttribute("aria-expanded","false"));if(restore&&selected)selected.focus();selected=null;}
root.addEventListener("click",function(e){
const b=e.target.closest("[data-world-group]");if(!b)return;
if(typeof user==="undefined"||!user)return;
if(selected===b&&!panel.hidden){close(true);return;}
close(false);
const group=document.querySelectorAll("#departmentMenu .habitat-department")[Number(b.dataset.worldGroup)];
if(!group)return;
selected=b;b.setAttribute("aria-expanded","true");heading.textContent=group.querySelector("summary").textContent.trim();
group.querySelectorAll(".tab[data-tab]").forEach(t=>{if(t.hidden||t.style.display==="none")return;const button=document.createElement("button");button.type="button";button.textContent=t.textContent.trim();button.dataset.homeTarget=t.dataset.tab;list.append(button);});
panel.hidden=false;const first=list.querySelector("button");if(first)first.focus({preventScroll:true});
});
panel.addEventListener("click",function(e){if(e.target.closest("[data-world-dismiss]"))close(true);});
document.addEventListener("click",function(e){
if(e.target.closest("[data-world-menu]")){const menu=document.getElementById("departmentToggle");if(menu)menu.click();}
if(e.target.closest("[data-world-pulse]")){const pulse=document.getElementById("habitatFreeWill");if(pulse)pulse.click();}
if(!panel.hidden&&(e.target.closest(".tab[data-tab]")||e.target.closest("[data-home-target]"))){setTimeout(()=>{if(root.hidden)close(false);},0);}
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden){e.preventDefault();close(true);}});
})();
