/* Home Management — shared household records, no local persistence or permission changes. */
(function(){
"use strict";
var ROOMS=[["bedroom","Bedroom",0],["content","Content room",0],["bathroom","Bathroom",1],["pantry","Pantry",1],["kitchen","Kitchen",1],["living","Living room",2],["car","Car",2]];
var STAGES=["Laundry","Declutter","Move & dust","Deep clean","Restore"];
var DAYS=["2026-12-28","2026-12-29","2026-12-30","2026-12-31"];
var CYCLES=["Wash","Dry","Fold","Put away"];
var memory={};
function dateNow(){var p=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());var m={};p.forEach(function(x){m[x.type]=x.value;});return m.year+"-"+m.month+"-"+m.day;}
function addDays(d,n){var x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
function dom(tag,cls,str){var x=document.createElement(tag);if(cls)x.className=cls;if(str!=null)x.textContent=str;return x;}
function btn(cls,str,fn){var x=dom("button",cls,str);x.type="button";x.onclick=fn;return x;}
function content(r){return r.content||{};}
function isReset(r){return content(r).hm_kind==="reset-task";}
function isRhythm(r){return content(r).hm_kind==="rhythm-task";}
function isLaundry(r){return content(r).hm_kind==="laundry";}
function percentage(n,d){return d?Math.round(n/d*100):0;}
function count(rows,mode){return rows.filter(function(r){return isDone(r,mode);}).length;}
function isDone(r,mode){var c=content(r);return mode==="rhythm"?!!c.last_completed_at&&c.due_date>dateNow():!!c.done;}
function displayDate(d){if(!d)return "";return new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});}
function ring(n,d,name,kind,fn){var p=percentage(n,d),outer=fn?btn("hm-dial hm-"+kind,"",fn):dom("div","hm-dial hm-"+kind);
 outer.style.setProperty("--hm-percent",p+"%");outer.classList.toggle("hm-complete",d>0&&n===d);
 if(fn)outer.setAttribute("aria-label",name+", "+p+" percent");
 var face=dom("span","hm-dial-face"),val=dom("strong","hm-number",kind==="central"?n+" / "+d:p+"%");
 face.append(val,dom("span","hm-dial-label",name));outer.append(face);return outer;}
function meter(done,total){var b=dom("span","hm-meter");b.setAttribute("role","progressbar");b.setAttribute("aria-valuemin","0");b.setAttribute("aria-valuemax",String(total||1));b.setAttribute("aria-valuenow",String(done));var f=dom("span","hm-meter-fill");f.style.width=percentage(done,total)+"%";b.append(f);return b;}
window.renderHomeManagement=async function(root,space,uid,current){
 var state=memory[uid]||(memory[uid]={mode:"reset",room:"bedroom",stage:0,all:false});var rows=[],busy=false,error="",notice="",editing=null,host=dom("div","hm-shell");
 root.replaceChildren(host);host.append(dom("p","hm-notice","Loading your household…"));
 async function load(){
  var q=await db.from("private_space_records").select("id,title,content,updated_at").eq("space_id",space).order("created_at");
  if(!current())return false;
  if(q.error){error="Could not load the household. Please refresh.";return false;} rows=q.data||[];return true;
 }
 async function refresh(){if(busy)return;busy=true;error="";try{await load();}catch(e){error="Could not refresh the household.";}finally{busy=false;if(current())render();}}
 async function save(r,patch,taskTitle){
  if(busy||!current())return;busy=true;error="";notice="";render();
  try{
   var cc=Object.assign({},content(r),patch),stamp=new Date().toISOString();
   var payload={content:cc,updated_at:stamp};if(typeof taskTitle==="string")payload.title=taskTitle;
   var q=await db.from("private_space_records").update(payload).eq("space_id",space).eq("id",r.id).eq("updated_at",r.updated_at).select("id,title,content,updated_at").maybeSingle();
   if(!current())return;
   if(q.error||!q.data){error="This item changed or could not be saved. Latest household data loaded; try again.";await load();return;}
   rows=rows.map(function(x){return x.id===r.id?q.data:x;});if(typeof taskTitle==="string"){editing=null;if(patch.room)state.room=patch.room;if(state.mode==="reset"&&Number.isInteger(patch.stage))state.stage=patch.stage;}notice="Saved";
  }catch(e){error="Could not save this change. Please try again.";}finally{busy=false;if(current())render();}
 }
 function roomRows(id){return rows.filter(function(r){return (state.mode==="rhythm"?isRhythm(r):isReset(r))&&content(r).room===id;}).sort(function(a,b){return (content(a).stage||0)-(content(b).stage||0)||(content(a).position||0)-(content(b).position||0);});}
 function personName(){return (typeof profile!=="undefined"&&profile&&profile.display_name)||"Household member";}
 function taskRow(r){
  var c=content(r),done=isDone(r,state.mode),line=dom("div","hm-task"),label=dom("label","hm-task-label"),check=dom("input");check.type="checkbox";check.checked=done;check.disabled=busy;check.setAttribute("aria-label",r.title);
  check.onchange=function(){
   if(state.mode==="rhythm"){
    if(done){save(r,{due_date:c.previous_due||dateNow(),last_completed_at:null});}
    else{save(r,{previous_due:c.due_date||dateNow(),due_date:addDays(dateNow(),Number(c.cadence_days)||7),last_completed_at:new Date().toISOString(),completed_by:uid});}
   }else{save(r,{done:check.checked,completed_at:check.checked?new Date().toISOString():null,completed_by:check.checked?uid:null});}
  };
  label.append(check,dom("span",done?"hm-done":"",r.title));line.append(label);
  var own=c.assignee_id===uid;
  var claim=btn("hm-text-action",c.assignee_id?(c.assignee_name||"Claimed"):"Claim",function(){if(!c.assignee_id)save(r,{assignee_id:uid,assignee_name:personName()});else if(own)save(r,{assignee_id:null,assignee_name:null});});claim.disabled=busy||!!c.assignee_id&&!own;claim.title=own?"Release your claim":c.assignee_id?"Claimed by a household member":"Claim this task";line.append(claim);
  var actions=dom("div","hm-task-actions");actions.append(claim);
  var edit=btn("hm-text-action hm-edit",editing&&editing.id===r.id?"Close":"Edit",function(){
   editing=editing&&editing.id===r.id?null:{id:r.id,title:r.title,room:c.room,stage:Number(c.stage)||0,due:c.due_date||"",cadence:Number(c.cadence_days)||7,notes:c.notes||""};render();
   if(editing){var field=host.querySelector(".hm-editor input[name=taskTitle]");if(field)field.focus();}
  });edit.disabled=busy;edit.setAttribute("aria-label","Edit "+r.title);actions.append(edit);
  if(c.due_date)actions.append(dom("span","hm-due-label","Due "+displayDate(c.due_date)));line.append(actions);
  if(editing&&editing.id===r.id)line.append(taskEditor(r));return line;
 }
 function taskEditor(r){
  var d=editing,f=dom("form","hm-editor");
  f.setAttribute("aria-label","Edit task");
  function field(label,control){var l=dom("label","hm-editor-field");l.append(dom("span","",label),control);f.append(l);return control;}
  function input(name,type,value){var a=dom("input");a.name=name;a.type=type;a.value=value;a.disabled=busy;return a;}
  function select(name,options,value){var a=dom("select");a.name=name;a.disabled=busy;options.forEach(function(pair){var opt=dom("option","",pair[1]);opt.value=String(pair[0]);a.append(opt);});a.value=String(value);return a;}
  var title=field("Task",input("taskTitle","text",d.title));title.required=true;title.maxLength=200;
  var room=field("Room",select("taskRoom",ROOMS.map(function(v){return [v[0],v[1]];}),d.room));
  var due=field("Due date",input("taskDue","date",d.due));due.required=true;
  var phase,cadence;if(state.mode==="reset"){phase=field("Phase",select("taskPhase",STAGES.map(function(v,i){return [i,v];}),d.stage));}
  else{cadence=field("Repeat every (days)",input("taskCadence","number",d.cadence));cadence.min="1";cadence.max="365";cadence.step="1";cadence.required=true;}
  var notes=dom("textarea");notes.name="taskNotes";notes.rows=3;notes.value=d.notes;notes.disabled=busy;notes.maxLength=2000;field("Notes",notes);
  var controls=dom("div","hm-editor-actions"),cancel=btn("hm-text-action","Cancel",function(){editing=null;render();});cancel.disabled=busy;
  var submit=dom("button","hm-save-task","Save task");submit.type="submit";submit.disabled=busy;controls.append(cancel,submit);f.append(controls);
  f.onsubmit=function(e){e.preventDefault();if(busy||!current()||!f.reportValidity())return;
   var name=title.value.trim();if(!name){title.setCustomValidity("Enter a task name.");title.reportValidity();return;}
   var patch={room:room.value,due_date:due.value,notes:notes.value.trim()};if(phase)patch.stage=Number(phase.value);if(cadence)patch.cadence_days=Number(cadence.value);
   editing={id:r.id,title:name,room:patch.room,due:patch.due_date,notes:patch.notes,stage:phase?patch.stage:d.stage,cadence:cadence?patch.cadence_days:d.cadence};
   save(r,patch,name);
  };title.oninput=function(){title.setCustomValidity("");};return f;
 }
 function showLaundry(){
  var r=rows.find(isLaundry),s=dom("section","hm-laundry hm-laundry-queue"),header=dom("div","hm-laundry-header"),title=dom("h3","","Laundry cycle");
  header.append(title);s.append(header);if(!r){s.append(dom("span","","Laundry tracker unavailable."));return s;}
  var c=content(r),legacy=Number(c.step),legacyNumber=Math.max(1,Number(c.load_number)||1);
  if(!Number.isInteger(legacy)||legacy< -1||legacy>4)legacy=-1;
  // Preserve any running or finished legacy load, but don't count the old empty placeholder as a real load.
  var loads=Array.isArray(c.hm_loads)?c.hm_loads.slice():legacy>=0?[{id:"legacy-"+legacyNumber,owner:"Existing",number:legacyNumber,step:legacy,started_at:c.started_at||null,finished_at:c.finished_at||null}]:[];
  var prior=Array.isArray(c.hm_loads)?Math.max(0,Number(c.hm_prior_completed)||0):Math.max(0,legacyNumber-1);
  var finished=prior+loads.filter(function(l){return l.step===4;}).length,total=prior+loads.length;
  header.append(dom("span","hm-load",finished+" / "+total+" loads complete"));
  var removed=Array.isArray(c.hm_removed_loads)?c.hm_removed_loads.slice():[];
  function storeLoads(next,archive){save(r,{hm_loads:next,hm_prior_completed:prior,hm_removed_loads:archive||removed});}
  function removeLoad(l,name){if(busy||!current()||!confirm("Remove "+name+" from the laundry tracker? Its progress will be retained for undo."))return;
   var archive=removed.concat([{load:l,removed_at:new Date().toISOString(),removed_by:uid}]);if(state.laundrySelected===l.id)state.laundrySelected=null;storeLoads(loads.filter(function(x){return x.id!==l.id;}),archive);
  }
  if(removed.length){var undo=btn("hm-text-action hm-load-undo","Undo last removal",function(){var last=removed[removed.length-1];if(!last||!last.load||busy)return;state.laundrySelected=last.load.id;storeLoads(loads.concat([last.load]),removed.slice(0,-1));});undo.disabled=busy;header.append(undo);}
  var add=dom("form","hm-add-load"),who=dom("select"),qty=dom("input");who.name="laundryOwner";who.setAttribute("aria-label","Whose laundry");qty.type="number";qty.name="laundryQuantity";qty.min="1";qty.max="12";qty.step="1";qty.value=String(state.laundryQty||1);qty.setAttribute("aria-label","Number of loads");qty.required=true;
  ["Jaycie","Jacob","Shared"].forEach(function(name){var o=dom("option","",name);o.value=name;who.append(o);});who.value=state.laundryOwner||"Jaycie";
  who.onchange=function(){state.laundryOwner=who.value;};qty.onchange=function(){state.laundryQty=Number(qty.value)||1;};
  var whoLabel=dom("label","hm-laundry-field");whoLabel.append(dom("span","","Whose"),who);var qtyLabel=dom("label","hm-laundry-field");qtyLabel.append(dom("span","","Loads"),qty);
  var addBtn=dom("button","hm-add-load-button","+ Add loads");addBtn.type="submit";who.disabled=qty.disabled=addBtn.disabled=busy;add.append(whoLabel,qtyLabel,addBtn);s.append(add);
  add.onsubmit=function(e){e.preventDefault();if(busy||!current()||!add.reportValidity())return;var n=Number(qty.value);if(!Number.isInteger(n)||n<1||n>12||!["Jaycie","Jacob","Shared"].includes(who.value))return;
   var owner=who.value,next=loads.slice(),last=next.concat(removed.map(function(x){return x.load;}).filter(Boolean)).reduce(function(max,l){return l.owner===owner?Math.max(max,Number(l.number)||0):max;},0);
   for(var i=0;i<n;i++){var id=typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2)+"-"+i;next.push({id:id,owner:owner,number:last+i+1,step:-1});if(i===0)state.laundrySelected=id;}
   state.laundryOwner=owner;state.laundryQty=n;storeLoads(next);
  };
  var active=loads.filter(function(l){return l.step!==4;}),completed=loads.filter(function(l){return l.step===4;});
  function history(){
   if(!completed.length)return;
   var area=dom("div","hm-laundry-history"),toggle=btn("hm-text-action hm-history-toggle",state.showLaundryCompleted?"Hide completed loads":"View completed loads ("+completed.length+")",function(){state.showLaundryCompleted=!state.showLaundryCompleted;render();});toggle.setAttribute("aria-expanded",String(!!state.showLaundryCompleted));area.append(toggle);
   if(state.showLaundryCompleted)completed.forEach(function(l){var name=l.owner==="Existing"?"Load "+l.number:l.owner+" · Load "+l.number,line=dom("div","hm-load-history-row");line.append(dom("span","hm-load-name",name));
    var restore=btn("hm-text-action","Reopen",function(){if(busy||!current())return;state.laundrySelected=l.id;state.showLaundryCompleted=false;storeLoads(loads.map(function(x){return x.id===l.id?Object.assign({},x,{step:3,finished_at:null}):x;}));});restore.disabled=busy;restore.setAttribute("aria-label","Reopen "+name);line.append(restore);
    var remove=btn("hm-text-action hm-load-remove","Remove",function(){removeLoad(l,name);});remove.disabled=busy;remove.setAttribute("aria-label","Remove "+name);line.append(remove);area.append(line);
   });s.append(area);
  }
  if(!active.length){s.append(dom("p","hm-laundry-empty",finished?"All loads complete.":"No loads queued. Add a load to begin."));history();return s;}
  var selected=active.find(function(l){return l.id===state.laundrySelected;})||active.find(function(l){return l.step>=0&&l.step<4;})||active[0];
  var queue=dom("div","hm-load-list");queue.setAttribute("aria-label","Laundry loads");
  active.forEach(function(l){var status=l.step===-1?"Queued":CYCLES[l.step]||"Queued",name=l.owner==="Existing"?"Load "+l.number:l.owner+" · Load "+l.number;
   var line=dom("div","hm-load-row"),row=btn("hm-load-select","",function(){state.laundrySelected=l.id;render();});row.setAttribute("aria-pressed",String(l.id===selected.id));row.append(dom("span","hm-load-name",name),dom("span","hm-load-status",status));var remove=btn("hm-text-action hm-load-remove","Remove",function(){removeLoad(l,name);});remove.setAttribute("aria-label","Remove "+name);remove.disabled=busy;line.append(row,remove);queue.append(line);
  });s.append(queue);
  var detail=dom("div","hm-load-detail"),name=selected.owner==="Existing"?"Load "+selected.number:selected.owner+" · Load "+selected.number;detail.append(dom("strong","hm-load-name",name));
  var step=selected.step,lane=dom("div","hm-cycle");CYCLES.forEach(function(name,i){var node=dom("span","hm-cycle-node"+(i===step?" active":"")+(i<step?" complete":""));node.append(dom("i","hm-cycle-dot"),dom("span","",name));lane.append(node);});detail.append(lane);
  var controls=dom("div","hm-load-controls"),action=step===-1?"Start wash":step===3?"Finish load":step===4?null:"Move to "+CYCLES[step+1];
  if(action){var advance=btn("hm-text-action",action,function(){var stamp=new Date().toISOString(),next=loads.map(function(l){return l.id===selected.id?Object.assign({},l,{step:step+1,started_at:step===-1?stamp:l.started_at,finished_at:step===3?stamp:null}):l;});state.laundrySelected=step===3?null:selected.id;if(step===3)state.showLaundryCompleted=false;storeLoads(next);});advance.disabled=busy;controls.append(advance);}
  detail.append(controls);s.append(detail);history();return s;
 }
 function render(){
  if(!current())return;
  host.replaceChildren();host.setAttribute("aria-busy",String(busy));var header=dom("header","hm-header"),left=dom("div","hm-heading");
  left.append(dom("h2","","Home Management"),dom("p","hm-subtitle",state.mode==="reset"?"Year-end reset · Dec 28–31":state.mode==="rhythm"?"Recurring room rhythm":"Shared household"));
  var nav=dom("nav","hm-nav");[["reset","Today"],["rhythm","Room Rhythm"],["household","Household"]].forEach(function(x){var b=btn("hm-tab",x[1],function(){state.mode=x[0];state.stage=0;state.all=false;render();});b.setAttribute("aria-pressed",String(state.mode===x[0]));nav.append(b);});
  nav.append(btn("hm-refresh","Refresh",refresh));header.append(left,nav);host.append(header);
  if(error||notice){var msg=dom("p",error?"hm-error":"hm-notice",error||notice);msg.setAttribute("role",error?"alert":"status");host.append(msg);}
  if(state.mode==="reset"){
   var days=dom("nav","hm-days");var labels=["Bedroom · Content","Bathroom · Pantry · Kitchen","Living room · Car","Final inspection"];
   DAYS.forEach(function(d,i){var b=btn("hm-day","",function(){var target=ROOMS.find(function(r){return r[2]===i;});if(target){state.room=target[0];state.stage=0;state.all=false;render();}else{state.mode="household";render();}});b.append(dom("strong","",["Mon 28","Tue 29","Wed 30","Thu 31"][i]),dom("span","",labels[i]));b.setAttribute("aria-current",d===dateNow()?"date":"false");days.append(b);});host.append(days);
  }
  if(state.mode==="household"){
   var hh=dom("section","hm-household"),reset=rows.filter(isReset);hh.append(dom("h3","","Final inspection"));
   ROOMS.forEach(function(room){var rr=reset.filter(function(r){return content(r).room===room[0];});var l=dom("div","hm-household-line");l.append(dom("span","",room[1]),meter(count(rr,"reset"),rr.length),dom("span","",count(rr,"reset")+" / "+rr.length));hh.append(l);});
   hh.append(dom("h3","","Shared assignments"));
   var owned=rows.filter(function(r){return (isReset(r)||isRhythm(r))&&content(r).assignee_id&&!isDone(r,isRhythm(r)?"rhythm":"reset");});
   if(!owned.length)hh.append(dom("p","","No outstanding claimed tasks."));
   owned.forEach(function(r){var l=dom("div","hm-household-line");l.append(dom("span","",r.title),dom("span","",content(r).assignee_name||"Claimed"));hh.append(l);});
   hh.append(dom("h3","","Other household records"),btn("hm-text-action","+ Add record",function(){editResidenceRecord(space,null,uid,"residence-home-management");}));
   rows.filter(function(r){return !content(r).hm_kind;}).forEach(function(r){hh.append(btn("hm-record",r.title,function(){readResidenceRecord(space,r,uid,"residence-home-management");}),btn("hm-text-action","Edit",function(){editResidenceRecord(space,r,uid,"residence-home-management");}));});host.append(hh,showLaundry());return;
  }
  var main=dom("div","hm-instruments"),cluster=dom("section","hm-orbit"),doneRooms=ROOMS.filter(function(r){var a=roomRows(r[0]);return a.length&&count(a,state.mode)===a.length;}).length;
  cluster.setAttribute("aria-label","Room progression");
  cluster.append(ring(doneRooms,ROOMS.length,state.mode==="rhythm"?"Areas tended":"Areas reset","central"));
  ROOMS.forEach(function(r,i){var a=roomRows(r[0]),d=ring(count(a,state.mode),a.length,r[1],"room",function(){state.room=r[0];state.stage=0;state.all=false;render();});d.style.setProperty("--hm-angle",String(-90+i*360/7)+"deg");d.classList.toggle("hm-selected",state.room===r[0]);d.setAttribute("aria-pressed",String(state.room===r[0]));cluster.append(d);});
  var panel=dom("section","hm-panel"),room=ROOMS.find(function(r){return r[0]===state.room;})||ROOMS[0],selected=roomRows(room[0]);panel.append(dom("h3","hm-room-title",room[1]));
  if(!selected.length)panel.append(dom("p","","No tasks scheduled for this room."));
  else if(state.mode==="rhythm"){
   panel.append(dom("p","hm-subtitle","Upcoming tasks are unchecked until completed. Each completed task resets on its next due date."));
   selected.forEach(function(r){panel.append(taskRow(r),dom("p","hm-cadence","Every "+(content(r).cadence_days||7)+" day(s) · due "+displayDate(content(r).due_date)));});
  }else{
   var next=selected.find(function(r){return !content(r).done;}),stages=dom("div","hm-stages");
   STAGES.forEach(function(name,i){var a=selected.filter(function(r){return Number(content(r).stage)===i;});if(!a.length)return;var b=btn("hm-stage","",function(){state.stage=i;state.all=false;render();});b.append(dom("span","",name),meter(count(a,"reset"),a.length),dom("span","hm-count",count(a,"reset")+" / "+a.length));b.setAttribute("aria-pressed",String(state.stage===i&&!state.all));stages.append(b);});panel.append(stages);
   var list=dom("div","hm-task-list");var visible=state.all?selected:selected.filter(function(r){return Number(content(r).stage)===state.stage;});
   if(!visible.length&&next){state.stage=Number(content(next).stage);visible=selected.filter(function(r){return Number(content(r).stage)===state.stage;});}
   list.append(dom("h4","",state.all?"Full sequence":STAGES[state.stage]));
   visible.forEach(function(r){list.append(taskRow(r));});panel.append(list);
   var links=dom("div","hm-actions");links.append(btn("hm-text-action",state.all?"Show current phase":"View full sequence",function(){state.all=!state.all;render();}));
   if(next){var go=btn("hm-primary","Go to next task",function(){state.stage=Number(content(next).stage);state.all=false;render();var first=host.querySelector(".hm-task input[type=checkbox]:not(:checked)");if(first)first.focus();});links.append(go);}else{links.append(dom("strong","hm-restored","Room restored"));}panel.append(links);
  }
  main.append(cluster,panel);host.append(main,showLaundry());
 }
 await load();if(current())render();
};
})();
