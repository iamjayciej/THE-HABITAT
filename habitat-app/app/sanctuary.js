/* Care + Records: navigation to existing data, no new storage or permissions. */
function prepareHealthDestination(destination){
 if(!user||!["Body Explorer","Healthcare Team","Appointments","Health Binder"].includes(destination))return;
 if(healthNav.uid!==user.id)healthNav={uid:user.id,space:"own",section:null,room:"body",layer:"Surface",view:"Front",region:"Right thigh"};
 healthNav.space="own";healthNav.room=destination==="Body Explorer"?"body":"binder";
 healthNav.section=["Healthcare Team","Appointments"].includes(destination)?destination:null;
}
document.addEventListener("click",function(e){
 var button=e.target.closest("[data-health-destination]");
 if(!button||typeof user==="undefined"||!user)return;
 var tab=document.getElementById("tabbtn-residence-health-wellness");
 if(!tab||tab.hidden||tab.style.display==="none")return;
 prepareHealthDestination(button.dataset.healthDestination);
},true);
function sanctuaryAppointmentDate(value){
 if(!value)return null;
 var day=/^\d{4}-\d{2}-\d{2}$/.test(value),parsed=new Date(day?value+"T00:00:00":value);
 if(!Number.isFinite(+parsed))return null;
 var cutoff=new Date();if(day)cutoff.setHours(0,0,0,0);
 if(parsed<cutoff)return null;
 return {timestamp:+parsed,label:parsed.toLocaleString(undefined,day?{dateStyle:"medium"}:{dateStyle:"medium",timeStyle:"short"})};
}
function clearSanctuary(){
 var next=document.getElementById("careNext"),pulse=document.getElementById("carePulseStatus");
 if(next)next.textContent="Checking your health binder…";
 if(pulse)pulse.textContent="Daily reminders and activity";
}
async function renderSanctuary(key,generation,uid){
 var root=document.getElementById("tab-"+key);
 if(!root||!user||user.id!==uid)return;
 function current(){return user&&user.id===uid&&loadGeneration===generation&&activeTab()===key&&!document.getElementById("appView").hidden;}
 root.querySelectorAll("[data-home-target]").forEach(function(b){
  var t=document.getElementById("tabbtn-"+b.dataset.homeTarget);
  b.hidden=!t||t.hidden||t.style.display==="none";
 });
 if(key!=="care")return;clearSanctuary();
 var focus=document.getElementById("careNext"),pulse=document.getElementById("carePulseStatus");
 async function appointments(){
  try{
   var spaces=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area","health-wellness").maybeSingle();
   if(!current())return;
   if(spaces.error)throw spaces.error;
   if(!spaces.data){focus.textContent="No scheduled visits recorded.";return;}
   var r=await db.from("private_space_records").select("title,date:content->>date,status:content->>status").eq("space_id",spaces.data.id).eq("content->>category","Appointments").in("content->>status",["Scheduled","Confirmed"]);
   if(!current())return;if(r.error)throw r.error;
   var upcoming=(r.data||[]).map(function(row){return {row:row,date:sanctuaryAppointmentDate(row.date)};}).filter(function(entry){return entry.date;}).sort(function(x,y){return x.date.timestamp-y.date.timestamp;});
   if(!upcoming.length){focus.textContent="No scheduled visits recorded.";return;}
   var top=upcoming[0],name=document.createElement("strong"),date=document.createElement("p");name.textContent=top.row.title;date.textContent=top.date.label;focus.replaceChildren(name,date);
  }catch(_){if(current())focus.textContent="Appointment preview unavailable. Open your health binder to check.";}
 }
 async function reminders(){
  try{var r=await db.rpc("free_will_list");if(!current()||r.error||!r.data||!Array.isArray(r.data.inbox))return;var n=r.data.inbox.length;pulse.textContent=n?n+" reminder"+(n===1?"":"s")+" waiting":"No reminders waiting";}catch(_){}
 }
 await Promise.all([appointments(),reminders()]);
}
new MutationObserver(function(){if(document.getElementById("appView").hidden)clearSanctuary();}).observe(document.getElementById("appView"),{attributes:true,attributeFilter:["hidden"]});
