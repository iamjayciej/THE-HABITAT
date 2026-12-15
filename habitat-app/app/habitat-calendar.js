/* Google Calendar agenda: only in memory, scoped to the signed-in Habitat user. */
var habitatCalendarCache={uid:null,range:null,events:[],status:null,loading:null};
function hcNode(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function hcButton(txt,fn,cls){var b=hcNode("button",cls||"",txt);b.type="button";b.onclick=fn;return b;}
async function hcRequest(action,body){if(!user)throw Error("Sign in to use Calendar");var uid=user.id,r=await db.functions.invoke("habitat-calendar",{body:Object.assign({action:action},body||{})});if(!user||user.id!==uid)throw Error("Session changed");if(r.error||!r.data||r.data.error)throw Error(r.data&&r.data.error||"Calendar connection unavailable");return r.data;}
function hcDay(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function hcBounds(month){var first=new Date(month.getFullYear(),month.getMonth(),1);var start=new Date(first.getFullYear(),first.getMonth(),1-first.getDay());var end=new Date(start.getFullYear(),start.getMonth(),start.getDate()+42);return [start,end];}
function hcOnDay(e,d){if(!e.start)return false;if(e.allDay){var day=hcDay(d);return e.start<=day&&(e.end?e.end>day:e.start===day);}var start=new Date(e.start),end=new Date(e.end||e.start),lo=new Date(d.getFullYear(),d.getMonth(),d.getDate()),hi=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);return start<hi&&(end>lo||start>=lo);}
function hcWhen(e){return e.allDay?"All day":new Date(e.start).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});}
function hcList(root,events,empty){root.replaceChildren();if(!events.length){root.append(hcNode("p","hc-empty",empty));return;}events.slice().sort(function(a,b){return String(a.start).localeCompare(String(b.start));}).forEach(function(e){var row=hcNode("div","hc-event"),meta=hcNode("div","hc-event-meta");row.dataset.slot=e.slot;row.append(hcNode("span","hc-time",hcWhen(e)));meta.append(hcNode("strong",null,e.title),hcNode("small",null,e.calendar));row.append(meta);root.append(row);});}
function renderHabitatCalendar(root){
 if(!root||!user)return;
 if(root._calendarUid===user.id)return;
 root._calendarUid=user.id;var uid=user.id,month=new Date(),day=new Date(),filter="all",events=[],serial=0,configuration=null;
 function alive(){return user&&user.id===uid&&root.isConnected&&!document.getElementById("formOverlay").hidden;}
 root.replaceChildren();root.classList.add("hc-room");
 var nav=hcNode("div","hc-monthnav"),label=hcNode("h3","hc-month"),grid=hcNode("div","hc-grid"),filters=hcNode("div","hc-filters"),agendaTitle=hcNode("h3","hc-agenda-title"),agenda=hcNode("div","hc-agenda"),status=hcNode("p","hc-status","Checking calendar connections…"),settings=hcNode("details","hc-connections"),summary=hcNode("summary",null,"Calendar connections"),accountPanel=hcNode("div","hc-account-panel");
 status.setAttribute("role","status");settings.append(summary,accountPanel);
 nav.append(hcButton("‹",function(){changeMonth(-1);}),label,hcButton("›",function(){changeMonth(1);}));
 var today=hcButton("Today",function(){month=new Date();day=new Date();draw();load();});
 ["all","personal","team"].forEach(function(k){var b=hcButton(k==="all"?"All":k==="personal"?"Personal":"Team",function(){filter=k;filters.querySelectorAll("button").forEach(function(n){n.setAttribute("aria-pressed",String(n===b));});draw();});b.setAttribute("aria-pressed",String(k==="all"));filters.append(b);});
 root.append(nav,today,filters,grid,agendaTitle,agenda,status,settings);
 function changeMonth(delta){month=new Date(month.getFullYear(),month.getMonth()+delta,1);day=new Date(month);events=[];draw();load();}
 function visible(){return events.filter(function(e){return filter==="all"||e.slot===filter;});}
 function draw(){
  label.textContent=month.toLocaleDateString(undefined,{month:"long",year:"numeric"});agendaTitle.textContent=day.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});grid.replaceChildren();
  ["S","M","T","W","T","F","S"].forEach(function(n){grid.append(hcNode("span","hc-weekday",n));});
  var start=hcBounds(month)[0];for(var i=0;i<42;i++){let d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),b=hcButton(String(d.getDate()),function(){day=d;draw();});b.className="hc-day";b.setAttribute("aria-label",d.toLocaleDateString(undefined,{dateStyle:"full"}));b.setAttribute("aria-pressed",String(hcDay(d)===hcDay(day)));if(d.getMonth()!==month.getMonth())b.classList.add("out");
   if(visible().some(function(e){return hcOnDay(e,d);}))b.classList.add("has-events");grid.append(b);}
  hcList(agenda,visible().filter(function(e){return hcOnDay(e,day);}),configuration&&configuration.configured?"No loaded events on this day.":"Connect Google Calendar to see your agenda.");
 }
 async function load(){
  var id=++serial;if(!configuration||!configuration.configured||!configuration.connections.length)return;status.textContent="Loading calendar…";var bounds=hcBounds(month);
  try{var r=await hcRequest("events",{from:bounds[0].toISOString(),to:bounds[1].toISOString(),filter:"all"});if(!alive()||id!==serial)return;events=r.events||[];status.textContent=r.partial?"Some calendars could not be fully loaded.":"Read-only · Google Calendar";draw();}catch(e){if(alive()&&id===serial)status.textContent="Could not load calendar events.";}
 }
 async function connectionStatus(){
  accountPanel.replaceChildren();try{configuration=await hcRequest("status");if(!alive())return;status.textContent=configuration.configured?"Read-only · Google Calendar":"Google Calendar setup is required before connecting.";settings.open=!configuration.connections.length;
   for(let slot of ["personal","team"]){let connected=configuration.connections.find(function(c){return c.slot===slot;}),section=hcNode("section","hc-account");section.append(hcNode("h4",null,slot==="personal"?"Personal":"Team Events"));
    if(connected){section.append(hcNode("p",null,connected.google_email));var manage=hcButton("Choose calendars",async function(){manage.disabled=true;try{var r=await hcRequest("calendars",{slot:slot});if(!alive())return;var box=hcNode("div","hc-choices");r.calendars.forEach(function(c){var l=hcNode("label"),input=document.createElement("input");input.type="checkbox";input.value=c.id;input.checked=r.selected.includes(c.id);l.append(input,document.createTextNode(c.title));box.append(l);});box.append(hcButton("Save selection",async function(){try{await hcRequest("select",{slot:slot,selected:Array.from(box.querySelectorAll("input:checked")).map(function(x){return x.value;})});if(alive()){box.remove();habitatCalendarCache.range=null;await connectionStatus();await load();}}catch(e){status.textContent=e.message;}}));section.append(box);manage.hidden=true;}catch(e){status.textContent=e.message;manage.disabled=false;}});
     section.append(manage,hcButton("Disconnect",async function(){if(!confirm("Disconnect this Google calendar account from The Habitat? Your Google events will not be deleted."))return;try{var result=await hcRequest("disconnect",{slot:slot});if(!alive())return;events=[];habitatCalendarCache.range=null;await connectionStatus();draw();await load();if(!result.revoked)status.textContent="Disconnected locally. Review Google account access to revoke remaining permission.";}catch(e){status.textContent=e.message;}}));
    }else{var connect=hcButton("Connect Google",async function(){connect.disabled=true;try{var r=await hcRequest("connect",{slot:slot});if(!alive())return;var url=new URL(r.url);if(url.origin!=="https://accounts.google.com")throw Error("Invalid authorization link");location.assign(url.href);}catch(e){if(alive()){status.textContent=e.message;connect.disabled=false;}}});connect.disabled=!configuration.configured;section.append(connect);}
    accountPanel.append(section);
   }draw();await load();
  }catch(e){if(alive())status.textContent="Calendar service unavailable.";}
 }
 draw();connectionStatus();
}
async function renderProductionGoogle(){
 var root=document.getElementById("productionCalendarEvents");if(!root||!user||activeTab()!=="callsheets")return;
 var uid=user.id,bounds=hcBounds(calCursor),range=bounds[0].toISOString(),cache=habitatCalendarCache;
 if(cache.uid!==uid){cache=habitatCalendarCache={uid:uid,range:null,events:[],status:null,loading:null};}
 function current(){return user&&user.id===uid&&activeTab()==="callsheets"&&habitatCalendarCache===cache&&hcBounds(calCursor)[0].toISOString()===range;}
 function draw(){if(!current())return;document.querySelectorAll("#calDays .day").forEach(function(b){var dot=b.querySelector(".hc-google-dot");if(dot)dot.remove();if(cache.events.some(function(e){return hcOnDay(e,new Date(b.dataset.day));}))b.append(hcNode("span","hc-google-dot"));});hcList(root,cache.events.filter(function(e){return hcOnDay(e,selDay);}),cache.status||"No Team Events on this day.");if(cache.status&&cache.events.length)root.append(hcNode("p","hc-status",cache.status));}
 if(cache.range===range){draw();return;}
 cache.range=range;cache.events=[];cache.status="Checking Team Events…";draw();
 try{var s=await hcRequest("status");if(!current())return;if(!s.configured||!s.connections.some(function(c){return c.slot==="team";})){cache.status="Connect Team Events in Pulse → Calendar.";draw();return;}var r=await hcRequest("events",{from:range,to:bounds[1].toISOString(),filter:"team"});if(!current())return;cache.events=r.events||[];cache.status=r.partial?"Some events could not be loaded.":null;draw();}catch(_){if(current()){cache.status="Team calendar unavailable.";draw();}}
}
new MutationObserver(function(){if(document.getElementById("appView").hidden){habitatCalendarCache={uid:null,range:null,events:[],status:null,loading:null};var r=document.getElementById("productionCalendarEvents");if(r)r.replaceChildren();}}).observe(document.getElementById("appView"),{attributes:true,attributeFilter:["hidden"]});
