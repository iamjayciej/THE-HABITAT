/* Residence Health Binder. Data stays in existing RLS-protected private spaces. */
var healthSections=[
 ["Healthcare Team","Care providers and coordination"],
 ["Appointments","Visits, preparation and follow-up"],
 ["Medical History","Records, labs and clinical history"],
 ["Cycle & Hormonal Health","Cycle and symptom observations"],
 ["Mental & Emotional Health","Private reflections and care"],
 ["Physical Performance","Mobility, fitness and recovery"],
 ["Nutrition & Supplements","Nutrition, tolerances and supplements"],
 ["Insurance & Benefits","Coverage, referrals and benefits"]
];
var healthBodyRegions=["Head & neck","Chest","Abdomen","Pelvis","Back","Arms & hands","Legs & feet","Whole body","Right shoulder","Left shoulder","Right arm","Left arm","Right hand","Left hand","Right hip","Left hip","Right thigh","Left thigh","Right knee","Left knee","Right lower leg","Left lower leg","Right ankle & foot","Left ankle & foot","Upper back","Lower back"];
var healthGroups=["Core & Preventive Care","Specialized Medical Care","Physical Development & Restoration","Extended Performance & Wellness","Care Coordination"];
var healthNav={uid:null,space:null,section:null,room:"body",layer:"Surface",view:"Front",region:"Right thigh"};
function hbEl(tag,cls,value){var n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function hbButton(label,handler,cls){var b=hbEl("button",cls||"btn ghost",label);b.type="button";b.onclick=handler;return b;}
function hbContent(r){return r.content&&typeof r.content==="object"?r.content:{};}
function hbCategory(r){var c=hbContent(r).category;return healthSections.some(function(x){return x[0]===c;})?c:"Medical History";}
function hbCompare(a,b){var A=hbContent(a),B=hbContent(b);return (Number(A.sort_order)||999)-(Number(B.sort_order)||999)||a.title.localeCompare(b.title);}
async function renderHealthBinder(){
 var root=el("residence-content-health-wellness"),uid=user&&user.id,tab="residence-health-wellness",generation=loadGeneration;
 if(!root||!uid||activeTab()!==tab)return;
 if(healthNav.uid!==uid)healthNav={uid:uid,space:null,section:null,room:"body",layer:"Surface",view:"Front",region:"Right thigh"};
 function current(){return user&&user.id===uid&&activeTab()===tab&&generation===loadGeneration;}
 root.replaceChildren();var status=hbEl("p","hb-status","Loading your health binder…");status.setAttribute("role","status");root.append(status);
 var result=await db.from("private_spaces").select("id,owner_id").eq("residence_area","health-wellness");
 if(!current())return;
 if(result.error){status.textContent="Could not load this health space.";root.append(hbButton("Retry",renderHealthBinder));return;}
 var own=result.data.find(function(s){return s.owner_id===uid;}),peer=result.data.find(function(s){return s.owner_id!==uid;});
 var chosen=healthNav.space==="peer"&&peer?peer:own;
 var records=[];
 if(chosen){var rr=await db.from("private_space_records").select("id,title,content,created_at").eq("space_id",chosen.id).order("created_at",{ascending:false});
 if(!current())return;if(rr.error){status.textContent="Could not load your health records.";root.append(hbButton("Retry",renderHealthBinder));return;}records=rr.data||[];}
 var sharedWithMe=chosen&&chosen.owner_id!==uid,privacy="Your space";
 if(chosen&&!sharedWithMe){var privacyRes=await db.rpc("residence_privacy_status");if(!current())return;
 if(!privacyRes.error){var ps=(privacyRes.data||[]).find(function(s){return s.space_id===chosen.id;});privacy=ps&&ps.shared?"Shared by you":"Private to you";}else privacy="Privacy status unavailable";}
 if(sharedWithMe)privacy="Shared with you";
 async function ensureSpace(){
  if(chosen)return chosen.id;
  var w=await db.from("private_spaces").upsert({owner_id:uid,title:"Health & Wellness",residence_area:"health-wellness"},{onConflict:"owner_id,residence_area",ignoreDuplicates:true}).select("id,owner_id").maybeSingle();
  if(!current())return null;
  if(!w.error&&!w.data)w=await db.from("private_spaces").select("id,owner_id").eq("owner_id",uid).eq("residence_area","health-wellness").single();
  if(!current())return null;if(w.error||!w.data){showError("Could not create your health space.");return null;}chosen=w.data;return chosen.id;
 }
 async function add(category){if(!current())return;var id=await ensureSpace();if(id&&current())editHealthRecord(id,null,uid,category);}
 function draw(){
  if(!current())return;root.replaceChildren();
  var shell=hbEl("div","hb-shell");root.append(shell);
  var mast=hbEl("header","hb-mast"),intro=hbEl("div");intro.append(hbEl("span","hb-kicker",privacy),hbEl("h3","hb-title",healthNav.section||(healthNav.room==="binder"?"Health Binder":"Body Explorer")));
  mast.append(intro);
  var sections=hbEl("nav","hb-room-tabs");sections.setAttribute("aria-label","Health workspace");
  [["Body Explorer","body",null],["Care Team","binder","Healthcare Team"],["Appointments","binder","Appointments"],["Health Binder","binder",null]].forEach(function(pair){
   var b=hbButton(pair[0],function(){if(!current())return;healthNav.room=pair[1];healthNav.section=pair[2];draw();},"hb-room-tab");
   if(healthNav.room===pair[1]&&(healthNav.section===pair[2]||(pair[0]==="Health Binder"&&!["Healthcare Team","Appointments"].includes(healthNav.section))))b.setAttribute("aria-current","page");
   sections.append(b);
  });
  shell.append(mast,sections);
  if(peer){var chooser=hbEl("select","hb-space-select");chooser.setAttribute("aria-label","Health space");[["own","My health space"],["peer","Shared with me"]].forEach(function(o){var opt=hbEl("option",null,o[1]);opt.value=o[0];chooser.append(opt);});chooser.value=sharedWithMe?"peer":"own";chooser.onchange=function(){healthNav.space=chooser.value;healthNav.section=null;renderHealthBinder();};shell.append(chooser);}
  var team=records.filter(function(r){return hbCategory(r)==="Healthcare Team";}),appointments=records.filter(function(r){return hbCategory(r)==="Appointments";});
  var upcoming=appointments.filter(function(r){var c=hbContent(r);return c.date&&["Scheduled","Confirmed"].includes(c.status)&&new Date(c.date)>=new Date();}).sort(function(a,b){return hbContent(a).date.localeCompare(hbContent(b).date);});
  if(!healthNav.section){
   if(healthNav.room!=="binder"){
    renderAnatomyRoom(shell,records,chosen,sharedWithMe,uid,current,ensureSpace,draw);
    return;
   }
   var index=hbEl("div","hb-binder-index"),summary=hbEl("aside","hb-binder-summary");shell.append(index);index.append(summary);
   var confirmed=team.filter(function(r){return hbContent(r).status==="Confirmed provider";}).length;
   summary.append(hbEl("h4","hb-index-title","Care at a glance"));
   var stats=hbEl("div","hb-stats");[[confirmed,"Confirmed providers"],[upcoming.length,"Upcoming visits"]].forEach(function(x){var cell=hbEl("div","hb-stat");cell.append(hbEl("strong",null,String(x[0])),hbEl("span",null,x[1]));stats.append(cell);});summary.append(stats);
   if(upcoming.length){var r=upcoming[0];var next=hbButton("",function(){if(current()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-next");next.append(hbEl("small",null,"Next appointment"),hbEl("strong",null,r.title),hbEl("span",null,hbDate(hbContent(r).date)));summary.append(next);}
   else summary.append(hbEl("p","hb-atlas-empty","No scheduled visits recorded."));
   var directory=hbEl("div","hb-binder-directory");directory.append(hbEl("h4","hb-index-title","Your records"));index.append(directory);
   healthSections.forEach(function(sec){var b=hbButton("",function(){healthNav.section=sec[0];draw();},"hb-index-entry");var copy=hbEl("span","hb-index-copy");copy.append(hbEl("strong",null,sec[0]),hbEl("small",null,sec[1]));b.append(copy,hbEl("span","hb-index-count",String(records.filter(function(r){return hbCategory(r)===sec[0];}).length)),hbEl("span","hb-index-arrow","›"));directory.append(b);});return;
  }
  var key=healthNav.section,rows=records.filter(function(r){return hbCategory(r)===key;});
  var actions=hbEl("div","hb-actions");if(!sharedWithMe)actions.append(hbButton(key==="Appointments"?"+ Add appointment":key==="Healthcare Team"?"+ Add care role":"+ Add record",function(){add(key);},"hb-record-add"));shell.append(actions);
  if(!rows.length){shell.append(hbEl("p","hb-empty","No entries yet."));return;}
  var list=hbEl("div","hb-record-list");shell.append(list);
  function recordCard(r){
   var c=hbContent(r),card=hbEl("article","hb-record"),open=hbButton(r.title,function(){if(current())readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title");card.append(open);
   if(key==="Healthcare Team"){if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));}
   if(key==="Appointments"){if(c.date)card.append(hbEl("p","hb-detail",hbDate(c.date)));if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));}
   if(key==="Appointments"){var briefing=hbButton("View briefing ›",function(){if(current())hbConsultation(chosen.id,r,uid,sharedWithMe);},"hb-consult-link");card.append(briefing);}if(sharedWithMe){list.append(card);return;}var menu=hbEl("details","quiet-edit"),summary=hbEl("summary",null,"⋯");summary.setAttribute("aria-label","Record options");menu.append(summary,hbButton("Edit",function(){menu.open=false;if(current())editHealthRecord(chosen.id,r,uid,key);}),hbButton("Delete",async function(){menu.open=false;if(!current()||!confirm("Delete this record?"))return;
    var files=await db.storage.from("habitat-private").list(r.id,{limit:1});if(!current())return;
    if(files.error||files.data&&files.data.some(function(x){return x.id;})){showError("Remove attachments before deleting this record.");return;}
    var gone=await db.from("private_space_records").delete().eq("id",r.id).eq("space_id",chosen.id).select("id").single();if(!current())return;if(gone.error){showError("Could not delete record.");return;}renderHealthBinder();}));card.append(menu);list.append(card);
  }
  if(key==="Healthcare Team"){
   healthGroups.concat(["Other"]).forEach(function(g){var group=rows.filter(function(r){var x=hbContent(r).group;return (healthGroups.includes(x)?x:"Other")===g;}).sort(hbCompare);if(!group.length)return;list.append(hbEl("h4","hb-group",g));group.forEach(recordCard);});
  }else if(key==="Appointments"){
   function groupOf(r){var x=hbContent(r),d=x.date&&new Date(x.date);if(["Completed","Cancelled"].includes(x.status))return "Visit history";if(d&&!Number.isNaN(+d)&&d<new Date())return "Past dates · follow up";if(d&&!Number.isNaN(+d)&&["Scheduled","Confirmed"].includes(x.status))return "Upcoming";return "To schedule";}
   ["Upcoming","To schedule","Past dates · follow up","Visit history"].forEach(function(g){var bucket=rows.filter(function(r){return groupOf(r)===g;}).sort(function(a,b){var x=String(hbContent(a).date||"9999"),y=String(hbContent(b).date||"9999");return g==="Visit history"||g==="Past dates · follow up"?y.localeCompare(x):x.localeCompare(y);});if(!bucket.length)return;list.append(hbEl("h4","hb-group",g));bucket.forEach(recordCard);});
  }
  else rows.forEach(recordCard);
 }
 draw();
}
/* Responsive personal body atlas. Private image fetches are RLS-authorized. */
function renderAnatomyRoom(shell,records,chosen,sharedWithMe,uid,current,ensureSpace,draw){
 var assets={Surface:{Front:"Front body clothed.webp",Side:"Side body clothed.webp",Back:"Back clothed.webp"},Muscles:{Front:"Front Muscles.webp",Back:"Back Muscles .webp"},Bones:{Front:"Front Bones.webp",Back:"Back Bones.webp"},Organs:{Front:"Front Organs Full Body.webp"}};
 var explorer=hbEl("section","hb-anatomy"),layers=hbEl("div","hb-layer-tabs"),angles=hbEl("div","hb-angle-tabs"),stage=hbEl("div","hb-atlas"),nav=hbEl("nav","hb-atlas-nav"),visual=hbEl("div","hb-atlas-visual"),figure=hbEl("div","hb-atlas-figure"),img=hbEl("img","hb-atlas-image"),markers=hbEl("div","hb-atlas-markers"),detail=hbEl("div","hb-atlas-detail"),note=hbEl("p","hb-atlas-note");
 var request=0,layer=healthNav.layer||"Surface",view=healthNav.view||"Front",selected=healthNav.region||"Right thigh";
 shell.append(explorer);explorer.append(layers,stage);stage.append(nav,visual,detail);visual.append(angles,figure,note);figure.append(img,markers);img.alt="Personal anatomical illustration";img.hidden=true;note.setAttribute("role","status");
 [["Body",null],["Movement","Physical Performance"],["Cycle","Cycle & Hormonal Health"],["Mind","Mental & Emotional Health"],["Nutrition","Nutrition & Supplements"],["Medical History","Medical History"],["Benefits","Insurance & Benefits"]].forEach(function(pair){var b=hbButton(pair[0],function(){if(!current())return;if(pair[1]){healthNav.section=pair[1];healthNav.room="binder";draw();}},"hb-atlas-nav-link");if(!pair[1])b.setAttribute("aria-current","page");nav.append(b);});
 var points={
 Front:[["Head & neck",50,18],["Right shoulder",31,27],["Left shoulder",69,27],["Chest",50,32],["Abdomen",50,42],["Pelvis",50,51],["Right arm",31,43],["Left arm",69,43],["Right hand",40,62],["Left hand",60,62],["Right thigh",42,68],["Left thigh",59,68],["Right knee",47,76],["Left knee",57,76],["Right lower leg",46,86],["Left lower leg",57,86],["Right ankle & foot",46,96],["Left ankle & foot",58,96]],
 Back:[["Head & neck",50,18],["Upper back",50,34],["Lower back",50,49],["Right shoulder",68,29],["Left shoulder",32,29],["Right hip",61,52],["Left hip",39,52],["Right thigh",60,65],["Left thigh",40,65],["Right knee",59,75],["Left knee",41,75],["Right ankle & foot",59,94],["Left ankle & foot",41,94]],
 Side:[["Head & neck",53,17],["Chest",57,32],["Abdomen",57,43],["Back",43,36],["Pelvis",50,54],["Arms & hands",50,47],["Legs & feet",50,75]]
 };
 function live(){return current()&&explorer.isConnected;}
 function renderMarkers(){markers.replaceChildren();if(img.hidden||sharedWithMe||layer!=="Surface")return;(points[view]||[]).forEach(function(p){var dot=hbButton("",function(){showRegion(p[0]);},"hb-atlas-dot");dot.style.setProperty("--x",p[1]+"%");dot.style.setProperty("--y",p[2]+"%");dot.title=p[0];dot.setAttribute("aria-label",p[0]);dot.setAttribute("aria-pressed",String(p[0]===selected));if(records.some(function(r){return hbContent(r).body_region===p[0];}))dot.classList.add("has-observation");markers.append(dot);});}
 function showRegion(region){selected=region;healthNav.region=region;detail.replaceChildren();var label=hbEl("label","hb-atlas-region-label","Body region"),select=hbEl("select","hb-atlas-region");select.setAttribute("aria-label","Body region");healthBodyRegions.forEach(function(k){var opt=hbEl("option",null,k);opt.value=k;select.append(opt);});select.value=region;select.onchange=function(){showRegion(select.value);};label.append(select);detail.append(hbEl("span","hb-atlas-kicker","Observation history"),hbEl("h4","hb-atlas-title",region),label);if(!sharedWithMe)detail.append(hbButton("+ Add observation",async function(){if(!live())return;var id=await ensureSpace();if(id&&live())editHealthRecord(id,null,uid,"Medical History",region);},"hb-atlas-add"));var history=hbEl("div","hb-atlas-history");detail.append(history);
 var matches=records.filter(function(r){return hbContent(r).body_region===region;});
 function event(r){var entry=hbEl("div","hb-atlas-event");entry.append(hbEl("small",null,r.created_at?new Date(r.created_at).toLocaleDateString():""),hbButton(r.title,function(){if(live()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title"));history.append(entry);}
 if(!matches.length)history.append(hbEl("p","hb-atlas-empty","No observations linked to this exact region."));matches.forEach(event);
 var broad=/shoulder|arm|hand/.test(region.toLowerCase())?"Arms & hands":/hip|thigh|knee|lower leg|ankle|foot/.test(region.toLowerCase())?"Legs & feet":/upper back|lower back/.test(region.toLowerCase())?"Back":null;
 if(broad&&broad!==region){var related=records.filter(function(r){return hbContent(r).body_region===broad;});if(related.length){history.append(hbEl("h5","hb-atlas-related","Related · "+broad));related.forEach(event);}}
 renderMarkers();}
 async function refresh(){
  var n=++request;healthNav.layer=layer;healthNav.view=view;layers.replaceChildren();angles.replaceChildren();Object.keys(assets).forEach(function(k){var b=hbButton(k,function(){layer=k;if(!assets[k][view])view="Front";refresh();},"hb-layer");b.setAttribute("aria-pressed",String(k===layer));layers.append(b);});["Front","Side","Back"].forEach(function(k){var b=hbButton(k,function(){view=k;refresh();},"hb-angle");b.disabled=!assets[layer][k];b.setAttribute("aria-pressed",String(k===view));angles.append(b);});
  img.hidden=true;img.removeAttribute("src");markers.replaceChildren();note.textContent="Loading illustration…";
  if(sharedWithMe){note.textContent="Personal illustrations are available only in your own space.";return;}
  var res=await db.storage.from("habitat-private").download("Anatomy Assets/"+assets[layer][view]);
  if(!live()||n!==request)return;
  if(res.error||!res.data){note.textContent="Private illustration unavailable for this account.";return;}
  var url=URL.createObjectURL(res.data);img.onload=function(){URL.revokeObjectURL(url);if(!live()||n!==request)return;figure.style.aspectRatio=img.naturalWidth+"/"+img.naturalHeight;img.hidden=false;note.textContent=layer+" · "+view+" · Illustrative reference";renderMarkers();};img.onerror=function(){URL.revokeObjectURL(url);if(live()&&n===request)note.textContent="Unable to display illustration.";};img.src=url;
 }
 showRegion(selected);refresh();
}
function hbDate(v){if(!v)return "";var d=new Date(v);return Number.isNaN(+d)?v:d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short",hour12:true});}
function hbOptions(values){return values.map(function(v){return '<option value="'+esc(v)+'">'+esc(v)+'</option>';}).join("");}
function editHealthRecord(space,record,uid,category,region){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=record?hbContent(record):{},cat=record?hbCategory(record):category||"Medical History",team=cat==="Healthcare Team",visit=cat==="Appointments";
 var fields='<label>Title<input name="title" maxlength="200" required autocomplete="off"></label>';
 if(team)fields+='<label>Care division<select name="group">'+hbOptions(healthGroups.concat(["Other"]))+'</select></label>';
 if(team||visit)fields+='<label>Provider / practice<input name="provider" maxlength="200" autocomplete="off"></label><label>Status<select name="status">'+hbOptions(team?["Not selected","Researching","In-network verified","Confirmed provider","Inactive"]:["To schedule","Scheduled","Confirmed","Completed","Cancelled"])+'</select></label><label>Phone<input name="phone" type="tel" maxlength="80" autocomplete="off"></label><label>Address<input name="address" maxlength="300" autocomplete="off"></label>'+(team?'<label>Website<input name="website" type="url" maxlength="500" autocomplete="off"></label>':'')+'<label>Insurance verification / source<input name="insurance" maxlength="400" autocomplete="off"></label>';
 if(visit)fields+='<label>Appointment date &amp; time<input name="date" type="datetime-local"></label>';
 if(!team&&!visit)fields+='<label>Body region (optional)<select name="body_region"><option value="">Not associated</option>'+hbOptions(healthBodyRegions)+'</select></label>';
 fields+='<label>Notes<textarea name="notes" rows="7" autocomplete="off"></textarea></label><button type="submit" class="btn">Save '+(visit?"appointment":"record")+'</button>';
 var f=openForm(record?"Edit "+record.title:"Add "+cat,fields,true);
 var values=Object.assign({title:record?record.title:"",body_region:region||""},c);
 Object.keys(values).forEach(function(k){if(f.elements[k]&&typeof values[k]==="string")f.elements[k].value=values[k];});
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
 if(record)mountResidenceAttachments(f,record.id,uid,tab);
 else f.querySelector("[data-editor-save]").before(hbEl("p","hint","Save this record first to attach files."));
 f.addEventListener("submit",async function(e){e.preventDefault();if(f._saving||!user||user.id!==uid||activeTab()!==tab)return;var title=formVal(f,"title");if(!title)return;
  var content=Object.assign({},c,{category:cat,notes:formVal(f,"notes")});
  ["group","provider","status","phone","address","website","insurance","date","body_region"].forEach(function(k){if(f.elements[k])content[k]=formVal(f,k);});
  if(f.elements.website&&content.website&&!/^https?:\/\//i.test(content.website)){showError("Use an http or https website address.");return;}
  f._saving=true;try{var payload={title:title,content:content},r=record?await db.from("private_space_records").update(payload).eq("id",record.id).eq("space_id",space).select("id").single():await db.from("private_space_records").insert(Object.assign({space_id:space},payload)).select("id").single();
   if(!user||user.id!==uid||activeTab()!==tab||!f.isConnected||el("formOverlay").hidden)return;
   if(r.error){showError("Could not save health record.");return;}closeOv("formOverlay");renderHealthBinder();
  }finally{f._saving=false;}
 });
}

function hbBriefTopics(notes){
 var known=["Priority concerns","Cardiovascular & respiratory","Musculoskeletal","Hormonal & reproductive","Nutrition & metabolism","Dermatology & allergies","Sleep & recovery","Preventive medicine","Care coordination","Administrative","Sources"],groups=[],current=null;
 String(notes||"").split(/\r?\n/).forEach(function(line){
  var t=line.trim(),m=/^([^:]{1,45}):\s*(.*)$/.exec(t),label=m&&known.find(function(k){return k.toLowerCase()===m[1].trim().toLowerCase();});
  if(!current&&!groups.length&&/^CONSULTATION BRIEF\s*$/i.test(t))return;
  if(label){current={title:label,lines:[m[2]]};groups.push(current);return;}
  if(!current){if(!t)return;current={title:"Visit notes",lines:[]};groups.push(current);}
  current.lines.push(line);
 });
 return groups.map(function(g){return {title:g.title,text:g.lines.join("\n").trim()};});
}
function hbConsultation(space,record,uid,readonly){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record),f=openForm("Consultation brief",'<section class="hb-consult" data-consult-room></section>',true),root=f.querySelector("[data-consult-room]"),groups=hbBriefTopics(c.notes),selected=0;
 function current(){return user&&user.id===uid&&activeTab()===tab&&f.isConnected&&!el("formOverlay").hidden;}
 var tools=hbEl("nav","hb-consult-tools"),back=hbButton("‹ Appointment",function(){if(current())readHealthRecord(space,record,uid,readonly);},"hb-consult-link");
 tools.setAttribute("aria-label","Consultation actions");tools.append(back);
 if(!readonly)tools.append(hbButton("Edit notes",function(){if(current())editHealthRecord(space,record,uid,"Appointments");},"hb-consult-link"));
 root.append(tools);
 var head=hbEl("header","hb-consult-head");head.append(hbEl("h3","hb-consult-title",record.title));
 if(c.provider)head.append(hbEl("p","hb-consult-provider",c.provider));
 if(c.date)head.append(hbEl("p","hb-consult-date",hbDate(c.date)));
 root.append(head);
 if(!groups.length){root.append(hbEl("p","hb-empty","No consultation notes yet."));f._draftBaseline=formFingerprint(f);f._draftDirty=false;return;}
 var priority=groups.findIndex(function(g){return g.title==="Priority concerns";});if(priority>=0)selected=priority;
 var layout=hbEl("div","hb-consult-layout"),index=hbEl("details","hb-consult-index"),summary=hbEl("summary",null,"All topics"),nav=hbEl("nav","hb-consult-topic-list"),pane=hbEl("article","hb-consult-pane"),heading=hbEl("h4","hb-consult-topic-title"),page=hbEl("span","hb-consult-page"),body=hbEl("div","hb-consult-copy"),steps=hbEl("nav","hb-consult-steps");
 heading.tabIndex=-1;index.open=window.matchMedia("(min-width: 720px)").matches;nav.setAttribute("aria-label","Consultation topics");index.append(summary,nav);
 var prev=hbButton("‹ Previous",function(){show(selected-1,true);},"hb-consult-link"),next=hbButton("Next ›",function(){show(selected+1,true);},"hb-consult-link");steps.setAttribute("aria-label","Move between topics");steps.append(prev,page,next);
 pane.append(heading,body,steps);layout.append(index,pane);root.append(layout);
 var links=groups.map(function(g,i){var b=hbButton(g.title,function(){if(current()){if(!window.matchMedia("(min-width: 720px)").matches)index.open=false;show(i,true);}},"hb-consult-topic");nav.append(b);return b;});
 function show(i,focus){
  if(!current()||i<0||i>=groups.length)return;selected=i;var g=groups[i];heading.textContent=g.title;body.replaceChildren();
  var paragraphs=g.text.split(/\n\s*\n/).filter(Boolean);if(!paragraphs.length)body.append(hbEl("p",null,"No notes for this topic."));else paragraphs.forEach(function(p){body.append(hbEl("p",null,p));});
  links.forEach(function(b,j){if(i===j)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
  summary.textContent="All topics ("+groups.length+")";page.textContent=(i+1)+" of "+groups.length;prev.disabled=i===0;next.disabled=i===groups.length-1;
  if(focus){heading.focus({preventScroll:true});heading.scrollIntoView({block:"nearest",behavior:"auto"});}
 }
 show(selected,false);f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}
function readHealthRecord(space,record,uid,readonly){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record);
 var f=openForm(record.title,'<article data-hb-reader class="residence-reader"></article><button type="button" data-hb-edit class="btn ghost">Edit record</button><button type="button" class="btn ghost" data-close-form>Close</button>',true),a=f.querySelector("[data-hb-reader]");
 a.append(hbEl("p",null,hbCategory(record)));
 [["Body region","body_region"],["Provider","provider"],["Division","group"],["Status","status"],["Appointment","date"],["Phone","phone"],["Address","address"],["Website","website"],["Insurance","insurance"]].forEach(function(x){if(!c[x[1]]||(x[1]==="website"&&hbCategory(record)==="Appointments"))return;var row=hbEl("div","hb-reader-field");row.append(hbEl("strong",null,x[0]),hbEl("p",null,x[1]==="date"?hbDate(c.date):c[x[1]]));a.append(row);});
 if(hbCategory(record)==="Appointments"){var briefing=hbButton("View briefing ›",function(){hbConsultation(space,record,uid,readonly);},"hb-consult-link");a.append(briefing);}else if(c.notes)a.append(hbEl("p","hb-notes",c.notes));
 if(readonly)f.querySelector("[data-hb-edit]").remove();else f.querySelector("[data-hb-edit]").onclick=function(){if(user&&user.id===uid&&activeTab()===tab)editHealthRecord(space,record,uid,hbCategory(record));};
 mountResidenceAttachments(f,record.id,uid,tab,true);f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}