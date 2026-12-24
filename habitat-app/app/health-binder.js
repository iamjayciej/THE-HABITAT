/* Residence Health Binder. Data stays in existing RLS-protected private spaces. */
var healthSections=[
 ["Healthcare Team","Care providers and coordination"],
 ["Appointments","Visits, preparation and follow-up"],
 ["Call Desk","Phone calls, scripts and follow-up notes"],
 ["Medical History","Records, labs and clinical history"],
 ["Family History","Bloodlines & inheritance"],
 ["Care Philosophy","Patient preferences and goals"],
 ["Cycle & Hormonal Health","Cycle and symptom observations"],
 ["Mental & Emotional Health","Private reflections and care"],
 ["Physical Performance","Mobility, fitness and recovery"],
 ["Nutrition & Supplements","Nutrition, tolerances and supplements"],
 ["Insurance & Benefits","Coverage, referrals and benefits"]
];
var healthBodyRegions=["Head & neck","Chest","Abdomen","Pelvis","Back","Arms & hands","Legs & feet","Whole body","Right shoulder","Left shoulder","Right arm","Left arm","Right hand","Left hand","Right hip","Left hip","Right thigh","Left thigh","Right knee","Left knee","Right lower leg","Left lower leg","Right ankle & foot","Left ankle & foot","Upper back","Lower back"];
var healthGroups=["Core & Preventive Care","Specialized Medical Care","Physical Development & Restoration","Extended Performance & Wellness","Care Coordination"];
var healthNav={uid:null,space:null,section:null,room:"body",layer:"Surface",view:"Front",region:null};
function hbEl(tag,cls,value){var n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function hbButton(label,handler,cls){var b=hbEl("button",cls||"btn ghost",label);b.type="button";b.onclick=handler;return b;}
function hbContent(r){return r.content&&typeof r.content==="object"?r.content:{};}
function hbCategory(r){var c=hbContent(r).category;return c||"Unclassified";}
function hbCompare(a,b){var A=hbContent(a),B=hbContent(b);return (Number(A.sort_order)||999)-(Number(B.sort_order)||999)||a.title.localeCompare(b.title);}
async function renderHealthBinder(){
 var root=el("residence-content-health-wellness"),uid=user&&user.id,tab="residence-health-wellness",generation=loadGeneration;
 if(!root||!uid||activeTab()!==tab)return;
 if(healthNav.uid!==uid)healthNav={uid:uid,space:null,section:null,room:"body",layer:"Surface",view:"Front",region:null};
 function current(){return user&&user.id===uid&&activeTab()===tab&&generation===loadGeneration;}
 root.replaceChildren();var status=hbEl("p","hb-status","Loading your health binder…");status.setAttribute("role","status");root.append(status);
 var result=await db.from("private_spaces").select("id,owner_id").eq("residence_area","health-wellness");
 if(!current())return;
 if(result.error){status.textContent="Could not load this health space.";root.append(hbButton("Retry",renderHealthBinder));return;}
 var own=result.data.find(function(s){return s.owner_id===uid;}),peer=result.data.find(function(s){return s.owner_id!==uid;});
 var chosen=healthNav.space==="peer"&&peer?peer:own;
 var records=[];
 if(chosen){var rr=await db.from("private_space_records").select("id,title,content,created_at,updated_at").eq("space_id",chosen.id).order("created_at",{ascending:false});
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
 function navigateHealth(room,section,initialMode,studyKey){
  if(!current()||(healthNav.room===room&&healthNav.section===section))return;
  var trail=healthNav.trail||(healthNav.trail=[]),snapshot={};Object.keys(healthNav).forEach(function(k){if(k!=="trail")snapshot[k]=healthNav[k];});trail.push(snapshot);if(trail.length>40)trail.shift();
  healthNav.room=room;healthNav.section=section;healthNav.labMode=initialMode||"";healthNav.studyMarker=studyKey||"";draw();
 }
 function backHealth(){
  if(!current())return;var trail=healthNav.trail||[],previous=trail.pop();
  if(previous){Object.keys(healthNav).forEach(function(k){if(k!=="trail")delete healthNav[k];});Object.assign(healthNav,previous);}
  else{healthNav.room="binder";healthNav.section=null;}
  draw();
 }
 function draw(){
  if(!current())return;root.replaceChildren();
  var shell=hbEl("div","hb-shell");root.append(shell);shell.dataset.habitatLocalBack="1";shell._habitatBack=function(){if(!current()||(!healthNav.section&&!(healthNav.trail||[]).length))return false;backHealth();return true;};
  var mast=hbEl("header","hb-mast"+(!healthNav.section||["Healthcare Team","Appointments"].includes(healthNav.section)?" hb-mast-primary":"")),intro=hbEl("div");intro.append(hbEl("span","hb-kicker",privacy),hbEl("h3","hb-title",healthNav.section||(healthNav.room==="binder"?"Health Binder":"Body Explorer")));
  mast.append(intro);
  var sections=hbEl("nav","hb-room-tabs");sections.setAttribute("aria-label","Health workspace");
  [["Health Binder","binder",null],["Body Explorer","body",null],["Care Team","binder","Healthcare Team"],["Appointments","binder","Appointments"]].forEach(function(pair){
   var b=hbButton(pair[0],function(){if(!current())return;navigateHealth(pair[1],pair[2]);},"hb-room-tab");
   if(healthNav.room===pair[1]&&(healthNav.section===pair[2]||(pair[0]==="Health Binder"&&!["Healthcare Team","Appointments"].includes(healthNav.section))))b.setAttribute("aria-current","page");
   sections.append(b);
  });
  shell.append(mast);
  if(healthNav.section){var localBack=hbButton("‹ Back",backHealth,"hb-room-return");shell.append(localBack);if(["Healthcare Team","Appointments"].includes(healthNav.section))shell.append(sections);}else shell.append(sections);
  if(peer){var chooser=hbEl("select","hb-space-select");chooser.setAttribute("aria-label","Health space");[["own","My health space"],["peer","Shared with me"]].forEach(function(o){var opt=hbEl("option",null,o[1]);opt.value=o[0];chooser.append(opt);});chooser.value=sharedWithMe?"peer":"own";chooser.onchange=function(){healthNav.space=chooser.value;healthNav.trail=[];healthNav.section=null;renderHealthBinder();};shell.append(chooser);}
  var team=records.filter(function(r){return hbCategory(r)==="Healthcare Team";}),appointments=records.filter(function(r){return hbCategory(r)==="Appointments";});
  var upcoming=appointments.filter(function(r){var c=hbContent(r);return c.date&&["Scheduled","Confirmed"].includes(c.status)&&new Date(c.date)>=new Date();}).sort(function(a,b){return hbContent(a).date.localeCompare(hbContent(b).date);});
  if(!healthNav.section){
   if(healthNav.room!=="binder"){
    renderAnatomyRoom(shell,records,chosen,sharedWithMe,uid,current,ensureSpace,draw,navigateHealth);
    return;
   }
   var index=hbEl("div","hb-binder-index"),summary=hbEl("aside","hb-binder-summary");shell.append(index);index.append(summary);
   var confirmed=team.filter(function(r){return hbContent(r).status==="Confirmed provider";}).length;
   summary.append(hbEl("h4","hb-index-title","Care at a glance"));
   var stats=hbEl("div","hb-stats");[[confirmed,"Confirmed providers"],[upcoming.length,"Upcoming visits"]].forEach(function(x){var cell=hbEl("div","hb-stat");cell.append(hbEl("strong",null,String(x[0])),hbEl("span",null,x[1]));stats.append(cell);});summary.append(stats);
   if(upcoming.length){var r=upcoming[0];var next=hbButton("",function(){if(current()&&chosen)hbConsultation(chosen.id,r,uid,sharedWithMe);},"hb-next");next.append(hbEl("small",null,"Next appointment"),hbEl("strong",null,r.title),hbEl("span",null,hbDate(hbContent(r).date)));summary.append(next);}
   else summary.append(hbEl("p","hb-atlas-empty","No scheduled visits recorded."));
   var directory=hbEl("div","hb-binder-directory");directory.append(hbEl("h4","hb-index-title","Your records"));index.append(directory);
   healthSections.forEach(function(sec){var b=hbButton("",function(){navigateHealth("binder",sec[0]);},"hb-index-entry");var copy=hbEl("span","hb-index-copy"),symbols={"Healthcare Team":"✚","Appointments":"◷","Medical History":"▤","Family History":"❦","Care Philosophy":"☼","Cycle & Hormonal Health":"◐","Mental & Emotional Health":"♡","Physical Performance":"↗","Nutrition & Supplements":"✳","Insurance & Benefits":"◇"};var symbol=hbEl("span","hb-index-symbol",symbols[sec[0]]||"◇");symbol.setAttribute("aria-hidden","true");copy.append(symbol,hbEl("strong",null,sec[0]));b.append(copy,hbEl("span","hb-index-count",String(records.filter(function(r){return hbCategory(r)===sec[0];}).length)));b.title=sec[1];directory.append(b);});return;
  }
  var key=healthNav.section,rows=records.filter(function(r){return hbCategory(r)===key;});
  function refreshHealth(){if(current())renderHealthBinder();}
  function familyContext(){return {spaceId:chosen?chosen.id:null,records:rows,uid:uid,readonly:!!sharedWithMe,current:current,ensureSpace:ensureSpace,refresh:refreshHealth};}
  var actions=hbEl("div","hb-actions");
  if(key==="Family History"){
   if(!sharedWithMe)actions.append(hbButton("+ Add family member",async function(){
    if(!current())return;
    var id=await ensureSpace();if(!id||!current())return;
    if(typeof editFamilyMember==="function")editFamilyMember(id,null,uid,tab,rows,refreshHealth);
    else showError("Family History editing is unavailable right now.");
   },"hb-record-add"));
  }else if(key==="Care Philosophy"){
   if(rows.length||!sharedWithMe)actions.append(hbButton(rows.length?"Open care philosophy":"+ Add care philosophy",async function(){
    if(!current())return;
    var id=chosen?chosen.id:await ensureSpace();if(!id||!current())return;
    if(rows.length){
     if(typeof openCarePhilosophy==="function")openCarePhilosophy(id,rows,uid,sharedWithMe,tab,refreshHealth);
     else showError("Care Philosophy is unavailable right now.");
    }else if(typeof editCarePhilosophy==="function")editCarePhilosophy(id,null,uid,tab,refreshHealth);
    else showError("Care Philosophy editing is unavailable right now.");
   },"hb-record-add"));
  }else if(!sharedWithMe)actions.append(hbButton(key==="Appointments"?"+ Add appointment":key==="Healthcare Team"?"+ Add care role":"+ Add record",function(){add(key);},"hb-record-add"));
  shell.append(actions);
  if(key==="Healthcare Team"||key==="Appointments"){
   var referrals=records.filter(function(r){var c=hbContent(r);return hbCategory(r)==="Healthcare Team"&&/referral|authorization|pending|discussed/i.test(String(c.status||""));});
   var desk=hbEl("details","hb-referral-desk");desk.append(hbEl("summary",null,"Referral coordination · "+referrals.length+" to review"));
   desk.append(hbEl("p","hb-detail","Review clinical urgency and dependencies with your care team before choosing appointment dates. This list does not assign medical priority."));
   referrals.sort(function(a,b){return (Number(hbContent(a).referral_order)||Infinity)-(Number(hbContent(b).referral_order)||Infinity);});
   referrals.forEach(function(r){var c=hbContent(r),line=hbEl("div","hb-referral-line");line.append(hbButton(r.title,function(){if(current()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title"),hbEl("span","hb-detail",[c.referral_order?"Order "+c.referral_order:"Unsequenced",c.status||"Review needed",c.referral_urgency,c.referral_dependencies,c.referral_readiness].filter(Boolean).join(" · ")));if(!sharedWithMe)line.append(hbButton("Update",function(){if(current()&&chosen)editHealthRecord(chosen.id,r,uid,"Healthcare Team");},"hb-consult-link"));desk.append(line);});
   if(!referrals.length)desk.append(hbEl("p","hb-empty","No referral-status records to review."));
   shell.append(desk);
  }
  if(key==="Family History"||key==="Care Philosophy"){
   var moduleRoot=hbEl("section",key==="Family History"?"hb-family-history-clinical":"hb-care-philosophy");
   shell.append(moduleRoot);
   var renderer=key==="Family History"?(typeof renderClinicalFamilyHistory==="function"?renderClinicalFamilyHistory:null):(typeof renderCarePhilosophy==="function"?renderCarePhilosophy:null);
   if(!renderer){moduleRoot.append(hbEl("p","hb-empty",key+" is unavailable right now. Please reload THE HABITAT and try again."));return;}
   Promise.resolve(renderer(moduleRoot,familyContext())).catch(function(){if(current())moduleRoot.replaceChildren(hbEl("p","hb-empty",key+" could not be displayed. Please reload THE HABITAT and try again."));});
   return;
  }
  if(!rows.length&&key!=="Medical History"){shell.append(hbEl("p","hb-empty","No entries yet."));return;}
  var list=hbEl("div","hb-record-list hb-focus-collection"+(key==="Healthcare Team"?" hb-care-collection":key==="Appointments"?" hb-visit-collection":""));shell.append(list);var pagination=hbEl("nav","hb-pagination");pagination.setAttribute("aria-label","Browse records");pagination.hidden=true;shell.append(pagination);
  function showPage(items,page,perPage,onPage){var total=Math.max(1,Math.ceil(items.length/perPage)),safe=Math.max(0,Math.min(page,total-1));items.slice(safe*perPage,(safe+1)*perPage).forEach(recordCard);pagination.hidden=total<=1;pagination.replaceChildren();if(total>1){var prev=hbButton("‹ Previous",function(){onPage(safe-1);},"hb-consult-link"),next=hbButton("Next ›",function(){onPage(safe+1);},"hb-consult-link");prev.disabled=safe===0;next.disabled=safe===total-1;pagination.append(prev,hbEl("span",null,(safe*perPage+1)+"–"+Math.min((safe+1)*perPage,items.length)+" of "+items.length),next);}return safe;}
  function recordCard(r){
   var c=hbContent(r),card=hbEl("article","hb-record hb-focus-card"),open=hbButton(r.title,function(){if(current())readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title");card.append(open);
   if(key==="Call Desk"){if(c.status)card.append(hbEl("span","hb-state",c.status));if(c.phone)card.append(hbEl("p","hb-detail",c.phone));}
   if(key==="Healthcare Team"){var mark=hbEl("span","hb-role-mark","✚");mark.setAttribute("aria-hidden","true");card.prepend(mark);if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));}
   if(key==="Appointments"){card.classList.add("hb-visit-row");var when=c.date&&new Date(c.date);if(when&&!Number.isNaN(+when)){var date=hbEl("div","hb-visit-date");date.append(hbEl("span",null,when.toLocaleDateString("en-US",{month:"short"})),hbEl("strong",null,String(when.getDate())));card.prepend(date);if(c.date.indexOf("T")!==-1)card.append(hbEl("p","hb-detail",when.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",hour12:true})));}else card.classList.add("hb-visit-undated");if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));if(c.visit_review)card.append(hbEl("span","hb-visit-reviewed","Review saved"));}
   if(key==="Appointments"){var briefing=hbButton("View briefing ›",function(){if(current())hbConsultation(chosen.id,r,uid,sharedWithMe);},"hb-consult-link");card.append(briefing);if(!sharedWithMe&&c.status!=="Cancelled")card.append(hbButton(c.visit_review?"View / edit review":"Review visit",function(){if(current())hbVisitReview(chosen.id,r,uid,false);},"hb-consult-link hb-review-link"));}if(sharedWithMe){list.append(card);return;}var menu=hbEl("details","quiet-edit"),summary=hbEl("summary",null,"⋯");summary.setAttribute("aria-label","Record options");menu.append(summary,hbButton("Edit",function(){menu.open=false;if(current())editHealthRecord(chosen.id,r,uid,key);}),hbButton("Delete",async function(){menu.open=false;if(!current()||!confirm("Delete this record?"))return;
    var files=await db.storage.from("habitat-private").list(r.id,{limit:1});if(!current())return;
    if(files.error||files.data&&files.data.some(function(x){return x.id;})){showError("Remove attachments before deleting this record.");return;}
    var gone=await db.from("private_space_records").delete().eq("id",r.id).eq("space_id",chosen.id).select("id").single();if(!current())return;if(gone.error){showError("Could not delete record.");return;}renderHealthBinder();}));card.append(menu);list.append(card);
  }
  if(key==="Healthcare Team"){
   var groups=healthGroups.concat(["Other"]).map(function(g){return {name:g,roles:rows.filter(function(r){var x=hbContent(r).group;return (healthGroups.includes(x)?x:"Other")===g;}).sort(hbCompare)};}).filter(function(g){return g.roles.length;});
   var map=hbEl("section","hb-care-map"),meter=hbEl("div","hb-care-meter"),dial=hbEl("div","hb-care-dial"),dialText=hbEl("div","hb-care-dial-text"),confirmed=rows.filter(function(r){return hbContent(r).status==="Confirmed provider";}).length;
   dial.style.setProperty("--completion",(100*confirmed/rows.length)+"%");dialText.append(hbEl("strong",null,confirmed+" / "+rows.length),hbEl("span",null,"Roles filled"));dial.append(dialText);meter.append(dial,hbEl("p",null,(rows.length-confirmed)+" roles still to establish"));
   var division=hbEl("nav","hb-care-divisions"),filter=hbEl("nav","hb-care-filter"),selectedGroup=healthNav.careGroup==="All roles"||groups.some(function(g){return g.name===healthNav.careGroup;})?healthNav.careGroup:groups[0].name,selectedFilter=healthNav.careFilter||"All",groupButtons=[],filterButtons=[],teamPage=0;
   division.setAttribute("aria-label","Care divisions");filter.setAttribute("aria-label","Provider status filter");map.append(meter,division);shell.insertBefore(map,list);shell.insertBefore(filter,list);
   function fillTeam(){list.replaceChildren();healthNav.careGroup=selectedGroup;healthNav.careFilter=selectedFilter;
    groupButtons.forEach(function(x){x.button.setAttribute("aria-pressed",String(x.name===selectedGroup));});filterButtons.forEach(function(x){x.button.setAttribute("aria-pressed",String(x.name===selectedFilter));});
    var filtered=groups.filter(function(g){return selectedGroup==="All roles"||selectedGroup===g.name;}).flatMap(function(g){return g.roles;}).filter(function(r){var confirmed=hbContent(r).status==="Confirmed provider";return selectedFilter==="All"||(selectedFilter==="Confirmed"?confirmed:!confirmed);});if(!filtered.length)list.append(hbEl("p","hb-empty","No roles match this view."));teamPage=showPage(filtered,teamPage,window.matchMedia("(max-width:600px)").matches?1:3,function(p){teamPage=p;fillTeam();});
   }
   [{name:"All roles",roles:rows}].concat(groups).forEach(function(g){var b=hbButton("",function(){selectedGroup=g.name;teamPage=0;fillTeam();},"hb-care-division"),copy=hbEl("span","hb-care-division-copy");copy.append(hbEl("strong",null,g.name),hbEl("small",null,g.roles.filter(function(r){return hbContent(r).status==="Confirmed provider";}).length+" of "+g.roles.length+" filled"));b.append(hbEl("span","hb-care-node"),copy);groupButtons.push({name:g.name,button:b});division.append(b);});
   ["All","To establish","Confirmed"].forEach(function(n){var b=hbButton(n,function(){selectedFilter=n;teamPage=0;fillTeam();},"hb-care-filter-link");filterButtons.push({name:n,button:b});filter.append(b);});fillTeam();
  }else if(key==="Appointments"){
   function groupOf(r){var x=hbContent(r),d=x.date&&new Date(x.date);if(["Completed","Cancelled"].includes(x.status))return "Visit history";if(d&&!Number.isNaN(+d)&&d<new Date())return "Past dates · follow up";if(d&&!Number.isNaN(+d)&&["Scheduled","Confirmed"].includes(x.status))return "Upcoming";return "To schedule";}
   var modes=["All visits","Upcoming","To schedule","Past dates · follow up","Visit history"],labels=["All","Upcoming","Unscheduled","Follow-up","History"],mode=modes.includes(healthNav.visitMode)?healthNav.visitMode:(modes.slice(1).find(function(g){return rows.some(function(r){return groupOf(r)===g;});})||"All visits"),bar=hbEl("nav","hb-visit-filter"),buttons=[],visitPage=0;bar.setAttribute("aria-label","Appointment views");shell.insertBefore(bar,list);
   function fillVisits(){healthNav.visitMode=mode;list.replaceChildren();buttons.forEach(function(x){x.button.setAttribute("aria-pressed",String(x.name===mode));});var filtered=modes.slice(1).filter(function(g){return mode==="All visits"||mode===g;}).flatMap(function(g){return rows.filter(function(r){return groupOf(r)===g;}).sort(function(a,b){var x=String(hbContent(a).date||"9999"),y=String(hbContent(b).date||"9999");return g==="Visit history"||g==="Past dates · follow up"?y.localeCompare(x):x.localeCompare(y);});});if(!filtered.length)list.append(hbEl("p","hb-empty","No visits in this view."));visitPage=showPage(filtered,visitPage,window.matchMedia("(max-width:600px)").matches?1:3,function(p){visitPage=p;fillVisits();});}
   modes.forEach(function(n,i){var b=hbButton(labels[i],function(){mode=n;visitPage=0;fillVisits();},"hb-care-filter-link");b.setAttribute("aria-label",n);buttons.push({name:n,button:b});bar.append(b);});fillVisits();
  }
  else if(key==="Medical History"){
   // Clinical journal: presentation only; existing private records and access rules remain unchanged.
   var journal=hbEl("section","hb-clinical-journal"),heading=hbEl("div","hb-journal-heading"),nav=hbEl("nav","hb-care-filter hb-journal-nav"),search=hbEl("input","hb-journal-search"),count=hbEl("p","hb-detail"),page=0,mode=healthNav.labMode||"",buttons=[],labView=healthNav.studyMarker?"Study my results":"Microscope";
   heading.append(hbEl("small",null,"PERSONAL CLINICAL JOURNAL"),hbEl("h3",null,"Your medical history"),hbEl("p",null,"Explore your records by clinical area."));
   search.type="search";search.placeholder="Find a record";search.setAttribute("aria-label","Search medical records");nav.setAttribute("aria-label","Clinical record categories");count.setAttribute("aria-live","polite");
   journal.append(heading,nav,search,count);shell.insertBefore(journal,list);
   function kind(r){var c=hbContent(r),explicit=String(c.record_kind||c.record_type||"").toLowerCase(),t=explicit+" "+r.title.toLowerCase();var exact=["Laboratory","Diagnostics","Immunizations","Provider notes","Clinical history"].find(function(k){return k.toLowerCase()===explicit;});if(exact)return exact;if(/vaccin|immuniz|tdap|tetanus/.test(t))return "Immunizations";if(/\blab\b|laboratory|bloodwork|blood work|blood test|lipid panel|cbc|metabolic panel|iron panel|urinalysis|biomarker/.test(t))return "Laboratory";if(/imaging|x-ray|mri|ultrasound|stress test|ecg|ekg|diagnostic|ct scan/.test(t))return "Diagnostics";return "Clinical history";}
   var trends=hbEl("section","hb-lab-trends"),trendSelect=hbEl("select"),trendBody=hbEl("div");trends.append(hbEl("h3",null,"Understand a result"),trendSelect,trendBody);var biology=hbEl("section","hb-biology");biology.hidden=true;journal.append(biology,trends);trendSelect.setAttribute("aria-label","Choose laboratory result to study");
   var series=new Map();rows.forEach(function(r){var c=hbContent(r),name=String(c.biomarker||"").trim(),unit=String(c.result_unit||"").trim(),raw=c.result_value,date=Date.parse(c.date);if(!name||!unit||raw==null||String(raw).trim()===""||!Number.isFinite(Number(raw))||!Number.isFinite(date))return;var key=JSON.stringify([name.toLowerCase(),unit]);if(!series.has(key))series.set(key,{name:name,unit:unit,points:[]});series.get(key).points.push({date:date,value:Number(raw),record:r,range:c.reference_interval,source:c.clinical_source});});
   var studyGroups=new Map();series.forEach(function(g,k){var d=hbLabGuides[g.name.toLowerCase().trim()],name=d?d[0]:"Other laboratory results";if(!studyGroups.has(name)){var group=hbEl("optgroup");group.label=name;studyGroups.set(name,group);trendSelect.append(group);}var o=hbEl("option",null,g.name+" · "+g.unit);o.value=k;studyGroups.get(name).append(o);});
   function drawTrend(){trendBody.replaceChildren();var g=series.get(trendSelect.value);if(!g){trendBody.append(hbEl("p","hb-empty","No dated numeric biomarker records yet."));return;}var pts=g.points.slice().sort(function(a,b){return a.date-b.date;}),latest=pts[pts.length-1];trendBody.append(hbLabLesson(g,latest,series,function(k){trendSelect.value=k;drawTrend();trendBody.scrollIntoView({block:"nearest",behavior:"smooth"});}));var archive=hbEl("details","hb-lab-history"),summary=hbEl("summary",null,"Measurement history & original records ("+pts.length+")");archive.append(summary);var chart=HabitatPresentation.trend(pts,g.name+" · "+g.unit);if(chart){var evolution=hbEl("section","hb-lab-evolution");evolution.append(hbEl("h5",null,"Your result over time"),chart,hbEl("p","hb-detail","Matching name and units only. Reference intervals may differ between labs."));trendBody.append(evolution);}else if(pts.length>1){archive.append(hbEl("p","hb-detail","Multiple results on the same date; a time trend requires distinct dates."));}else {archive.append(hbEl("p","hb-detail","One dated measurement. A trend becomes available with another comparable date."));}pts.slice().reverse().forEach(function(p){var line=hbEl("div","hb-referral-line");line.append(hbButton(new Date(p.date).toISOString().slice(0,10)+" · "+p.value+" "+g.unit,function(){if(current()&&chosen)readHealthRecord(chosen.id,p.record,uid,sharedWithMe);},"hb-record-title"),hbEl("span","hb-detail",[p.range?"Reported range: "+p.range:"",p.source||""].filter(Boolean).join(" · ")));archive.append(line);});archive.append(hbEl("p","hb-detail","Only matching biomarker names and units are grouped. Reference intervals may differ by laboratory."));trendBody.append(archive);}
   if(healthNav.studyMarker&&series.has(healthNav.studyMarker))trendSelect.value=healthNav.studyMarker;trendSelect.hidden=!series.size;trendSelect.onchange=drawTrend;drawTrend();
   var labNav=hbEl("nav","hb-lab-nav"),labTitle=hbEl("h3","hb-lab-title","Living Biology"),labButtons=[];labNav.setAttribute("aria-label","Bloodwork views");journal.insertBefore(labTitle,biology);journal.insertBefore(labNav,biology);["Microscope","Pathways","Study my results"].forEach(function(n){var b=hbButton(n,function(){labView=n;fill();},"hb-lab-nav-link");labButtons.push(b);labNav.append(b);});var labStudio=hbBloodBiology(biology,series,function(k){trendSelect.value=k;labView="Study my results";drawTrend();fill();trendBody.scrollIntoView({block:"nearest",behavior:"smooth"});});
   var archiveBack=hbButton("← Medical archive",function(){mode="";search.value="";fill();},"hb-consult-link");journal.insertBefore(archiveBack,nav);
   function fill(){list.replaceChildren();pagination.hidden=true;nav.hidden=!!mode;archiveBack.hidden=!mode;search.hidden=!mode;count.hidden=!mode;var inLab=mode==="Laboratory",results=labView==="Study my results";trends.hidden=!inLab||!results;biology.hidden=!inLab||results;labTitle.hidden=!inLab;labNav.hidden=!inLab;labButtons.forEach(function(b){b.setAttribute("aria-pressed",String(b.textContent===labView));});heading.hidden=!!mode;if(inLab){search.hidden=!results;count.hidden=!results;if(!results){labStudio.show(labView);return;}}if(!mode)return;
    var q=search.value.trim().toLowerCase(),filtered=rows.filter(function(r){return kind(r)===mode&&(!q||(r.title+" "+String(hbContent(r).notes||"")).toLowerCase().includes(q));}).sort(function(a,b){return String(hbContent(b).date||b.created_at||"").localeCompare(String(hbContent(a).date||a.created_at||""));});count.textContent=mode+" · "+filtered.length+" records";
    if(!filtered.length){list.append(hbEl("p","hb-empty","No matching records."));return;}
    if(mode==="Laboratory"){var groups=new Map();filtered.forEach(function(r){var c=hbContent(r),date=String(c.date||"Undated").slice(0,10),panel=c.panel||c.lab_panel||c.panel_name||"Laboratory results",k=date+" · "+panel;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});groups.forEach(function(items,k){var folder=HabitatPresentation.disclosure(k+" ("+items.length+")",function(body){items.forEach(function(r){var c=hbContent(r);body.append(hbButton(r.title+(c.result_value!=null?" · "+c.result_value+" "+(c.result_unit||""):""),function(){var key=JSON.stringify([String(c.biomarker||"").trim().toLowerCase(),String(c.result_unit||"").trim()]);if(series.has(key)){trendSelect.value=key;drawTrend();trendBody.scrollIntoView({block:"nearest",behavior:"smooth"});}else if(current()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title"));});});list.append(folder);});return;}
    filtered.forEach(function(r){var c=hbContent(r);list.append(HabitatPresentation.entry({date:c.date?hbDate(c.date):"Date not recorded",title:r.title,detail:c.clinical_source,open:function(){if(current()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);}}));});
   }
   ["Laboratory","Diagnostics","Immunizations","Provider notes","Clinical history"].forEach(function(n){var b=hbButton(n+" · "+rows.filter(function(r){return kind(r)===n;}).length,function(){mode=n;page=0;fill();},"hb-index-entry");nav.append(b);});nav.className="hb-archive-directory";search.oninput=function(){page=0;fill();};fill();

  }
  else {var recordPage=0;function fillRecords(){list.replaceChildren();recordPage=showPage(rows,recordPage,window.matchMedia("(max-width:600px)").matches?2:4,function(p){recordPage=p;fillRecords();});}fillRecords();}
 }
 draw();
}
/* Responsive personal body atlas. Private image fetches are RLS-authorized. */


/* Educational metadata only. Actual measurements are loaded from the authenticated private journal. */
var hbLabGuides={"red blood cells":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Counts the cells that carry oxygen from your lungs to your tissues.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"hemoglobin":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Measures the concentration of the iron-containing oxygen carrier inside red blood cells.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"hematocrit":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Measures the percentage of blood volume taken up by red cells.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"mcv":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Mean corpuscular volume: average size of one red blood cell, in femtoliters.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"mch":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Mean corpuscular hemoglobin: average amount of hemoglobin in a single red cell.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"mchc":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Mean corpuscular hemoglobin concentration: how concentrated hemoglobin is inside red cells.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"rdw":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Red cell distribution width: how much red blood cells vary in size.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"nucleated rbc":["Hematology","Blood cells · oxygen delivery","Bone marrow","Bloodstream","Complete blood count",["Hemoglobin","Hematocrit","Red blood cells","MCV","MCH","MCHC","RDW"],"https://medlineplus.gov/lab-tests/complete-blood-count-cbc/","Counts immature red cells that still contain a nucleus. Mature circulating red cells normally lack one.","These measures describe different properties of the same cell population; count, size and oxygen-carrying protein are not interchangeable.","How do the red cell measurements fit together, rather than looking at one number alone?"],"white blood cells":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Counts circulating leukocytes, which participate in immune defense.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"neut #":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Absolute count of neutrophils, rapid-response immune cells that engulf microbes.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"neut %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Share of circulating white cells that are neutrophils; it is not their absolute count.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"lymphocytes":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Absolute count of lymphocytes, which include B cells, T cells and natural killer cells.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"lymph %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Percentage of white cells that are lymphocytes, rather than the absolute number.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"mono #":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Absolute count of monocytes, cells that can enter tissues and mature into macrophages.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"mono %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Percentage of circulating white cells that are monocytes.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"eos #":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Absolute eosinophil count. These cells participate in allergic responses and defense against some parasites.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"eos %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Share of white cells that are eosinophils, not the absolute number.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"basophils":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Absolute count of basophils, cells involved in inflammatory and allergic signaling.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"basophils %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Percentage of circulating white cells that are basophils.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"immature granulocytes":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Counts early granulocyte forms circulating in the blood.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"immature granulocytes %":["Immunology","Immune cell populations","Bone marrow","Immune cells","Blood differential",["White blood cells","Neut #","Lymphocytes","Mono #","Eos #","Basophils"],"https://medlineplus.gov/ency/article/003657.htm","Share of white cells that are immature granulocytes.","The differential tells you how the white cell population is distributed. A change in percentage may reflect a change in another cell type.","Which absolute counts and percentages should be read together?"],"platelet count":["Hemostasis","Blood clot formation","Bone marrow","Platelets","Blood count",["Platelet count","MPV"],"https://medlineplus.gov/lab-tests/mpv-blood-test/","Counts fragments of larger bone marrow cells that help form a plug when blood vessels are damaged.","Number and size describe different characteristics of platelets. They don't directly measure the full clotting process.","What does platelet size add to the platelet count?"],"mpv":["Hemostasis","Blood clot formation","Bone marrow","Platelets","Blood count",["Platelet count","MPV"],"https://medlineplus.gov/lab-tests/mpv-blood-test/","Mean platelet volume: average size of circulating platelets.","Number and size describe different characteristics of platelets. They don't directly measure the full clotting process.","What does platelet size add to the platelet count?"],"ferritin":["Iron metabolism","Storage, transport and use","Iron stores","Transferrin","Hemoglobin",["Ferritin","Iron","Transferrin","TIBC","Iron saturation","Hemoglobin"],"https://medlineplus.gov/lab-tests/iron-tests/","Measures a protein that stores iron. Circulating ferritin provides information about iron stores but can also be influenced by inflammation.","Iron is incorporated into hemoglobin; storage, circulating iron and transport capacity answer different questions.","How should iron stores, transport and red cell indices be evaluated together?"],"iron":["Iron metabolism","Storage, transport and use","Iron stores","Transferrin","Hemoglobin",["Ferritin","Iron","Transferrin","TIBC","Iron saturation","Hemoglobin"],"https://medlineplus.gov/lab-tests/iron-tests/","Measures iron circulating in blood, rather than the total iron stored throughout the body.","Iron is incorporated into hemoglobin; storage, circulating iron and transport capacity answer different questions.","How should iron stores, transport and red cell indices be evaluated together?"],"transferrin":["Iron metabolism","Storage, transport and use","Iron stores","Transferrin","Hemoglobin",["Ferritin","Iron","Transferrin","TIBC","Iron saturation","Hemoglobin"],"https://medlineplus.gov/lab-tests/iron-tests/","Measures the protein that transports iron through the blood.","Iron is incorporated into hemoglobin; storage, circulating iron and transport capacity answer different questions.","How should iron stores, transport and red cell indices be evaluated together?"],"tibc":["Iron metabolism","Storage, transport and use","Iron stores","Transferrin","Hemoglobin",["Ferritin","Iron","Transferrin","TIBC","Iron saturation","Hemoglobin"],"https://medlineplus.gov/lab-tests/iron-tests/","Total iron-binding capacity: estimates how much iron the transport proteins can carry.","Iron is incorporated into hemoglobin; storage, circulating iron and transport capacity answer different questions.","How should iron stores, transport and red cell indices be evaluated together?"],"iron saturation":["Iron metabolism","Storage, transport and use","Iron stores","Transferrin","Hemoglobin",["Ferritin","Iron","Transferrin","TIBC","Iron saturation","Hemoglobin"],"https://medlineplus.gov/lab-tests/iron-tests/","The share of available iron-binding capacity occupied by iron.","Iron is incorporated into hemoglobin; storage, circulating iron and transport capacity answer different questions.","How should iron stores, transport and red cell indices be evaluated together?"],"c-reactive protein (crp)":["Inflammation","Immune signaling","Immune signals","Blood proteins and cells","Laboratory measurement",["C-Reactive Protein (CRP)","Sed Rate","White blood cells","Ferritin"],"https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/","Measures a liver-produced protein that can increase in response to inflammatory signaling.","CRP and ESR respond to inflammation in different ways. Neither can locate or identify its cause on its own.","What context or follow-up tests would help interpret these inflammatory signals?"],"sed rate":["Inflammation","Immune signaling","Immune signals","Blood proteins and cells","Laboratory measurement",["C-Reactive Protein (CRP)","Sed Rate","White blood cells","Ferritin"],"https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/","Erythrocyte sedimentation rate (ESR): measures how far red cells settle in a tube over a fixed time.","CRP and ESR respond to inflammation in different ways. Neither can locate or identify its cause on its own.","What context or follow-up tests would help interpret these inflammatory signals?"],"iga":["Immune proteins","Antibody defense","B cells","Antibodies","Blood sample",["IgA","White blood cells"],"https://medlineplus.gov/lab-tests/immunoglobulins-blood-test/","Immunoglobulin A is an antibody involved in mucosal immune defense; this test measures its level in blood.","Antibody levels and white cell counts measure different aspects of immune biology.","What prompted the IgA test, and how does it relate to other immune measurements?"],"creatinine":["Renal physiology","Filtration and waste","Metabolic waste","Kidneys","Blood sample",["Creatinine","Blood urea nitrogen (BUN)","Sodium","Potassium"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures a waste molecule arising mainly from muscle metabolism that is cleared through the kidneys.","Blood waste levels reflect more than filtration alone; body composition, fluids and other factors may matter.","How do these results fit with other measures of kidney function?"],"blood urea nitrogen (bun)":["Renal physiology","Filtration and waste","Metabolic waste","Kidneys","Blood sample",["Creatinine","Blood urea nitrogen (BUN)","Sodium","Potassium"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures nitrogen in urea, a waste product from protein metabolism that the kidneys remove.","Blood waste levels reflect more than filtration alone; body composition, fluids and other factors may matter.","How do these results fit with other measures of kidney function?"],"sodium":["Electrolytes","Fluid balance and electrical signaling","Dissolved ions","Body fluids","Nerves and muscles",["Sodium","Potassium","Chloride","Carbon dioxide","Anion Gap"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures a principal charged mineral outside cells that helps regulate fluid balance and nerve signaling.","Electrolytes function as a system. A concentration in blood does not necessarily reveal total body stores.","How do these electrolytes and acid-base measurements relate to one another?"],"potassium":["Electrolytes","Fluid balance and electrical signaling","Dissolved ions","Body fluids","Nerves and muscles",["Sodium","Potassium","Chloride","Carbon dioxide","Anion Gap"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures an ion essential to electrical activity in muscles and nerves, including the heart.","Electrolytes function as a system. A concentration in blood does not necessarily reveal total body stores.","How do these electrolytes and acid-base measurements relate to one another?"],"chloride":["Electrolytes","Fluid balance and electrical signaling","Dissolved ions","Body fluids","Nerves and muscles",["Sodium","Potassium","Chloride","Carbon dioxide","Anion Gap"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures an ion that helps regulate body fluids and acid-base balance.","Electrolytes function as a system. A concentration in blood does not necessarily reveal total body stores.","How do these electrolytes and acid-base measurements relate to one another?"],"carbon dioxide":["Electrolytes","Fluid balance and electrical signaling","Dissolved ions","Body fluids","Nerves and muscles",["Sodium","Potassium","Chloride","Carbon dioxide","Anion Gap"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","On a routine chemistry panel this generally reflects total carbon dioxide, mostly bicarbonate, involved in balancing acidity.","Electrolytes function as a system. A concentration in blood does not necessarily reveal total body stores.","How do these electrolytes and acid-base measurements relate to one another?"],"anion gap":["Electrolytes","Fluid balance and electrical signaling","Dissolved ions","Body fluids","Nerves and muscles",["Sodium","Potassium","Chloride","Carbon dioxide","Anion Gap"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","A calculated difference between selected measured positive and negative ions, used to study blood acid-base balance.","Electrolytes function as a system. A concentration in blood does not necessarily reveal total body stores.","How do these electrolytes and acid-base measurements relate to one another?"],"calcium":["Mineral regulation","Bone, nerve and muscle physiology","Intestine and kidneys","Circulating minerals","Bone and tissues",["Calcium","Phosphate","Magnesium, Blood","Vitamin D"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures calcium circulating in blood, a mineral involved in muscle contraction, nerve signaling and bone structure.","Mineral concentrations depend on interacting regulatory systems. Blood measurements are not identical to the total amount in tissues.","How should calcium, phosphate, magnesium and vitamin D be interpreted together?"],"phosphate":["Mineral regulation","Bone, nerve and muscle physiology","Intestine and kidneys","Circulating minerals","Bone and tissues",["Calcium","Phosphate","Magnesium, Blood","Vitamin D"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures circulating phosphate, needed for bones, energy-transfer molecules and cell membranes.","Mineral concentrations depend on interacting regulatory systems. Blood measurements are not identical to the total amount in tissues.","How should calcium, phosphate, magnesium and vitamin D be interpreted together?"],"magnesium, blood":["Mineral regulation","Bone, nerve and muscle physiology","Intestine and kidneys","Circulating minerals","Bone and tissues",["Calcium","Phosphate","Magnesium, Blood","Vitamin D"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures blood magnesium, which helps regulate enzyme activity and normal muscle and nerve function.","Mineral concentrations depend on interacting regulatory systems. Blood measurements are not identical to the total amount in tissues.","How should calcium, phosphate, magnesium and vitamin D be interpreted together?"],"albumin":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures a major protein made in the liver that helps maintain blood fluid balance and transports substances.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"protein":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures total protein, including albumin and globulins.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"alt":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Alanine aminotransferase: an enzyme found mainly in liver cells; its blood activity is measured.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"ast":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Aspartate aminotransferase: an enzyme in liver, muscle and other tissues; its blood activity is measured.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"alkaline phosphatase":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures activity of an enzyme found in several tissues including liver and bone.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"bilirubin":["Hepatic physiology","Protein production and processing","Liver and other tissues","Blood chemistry","Laboratory measurement",["Albumin","Protein","ALT","AST","Alkaline phosphatase","Bilirubin"],"https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/","Measures a breakdown product of heme from aging red cells that is processed by the liver.","Proteins, enzyme activities and breakdown products report different biological processes. They do not alone establish a diagnosis or localize the cause of an abnormal result.","Which related results help clarify what this measurement represents?"],"blood glucose":["Glucose metabolism","Energy availability and time","Glucose in blood","Cells and hemoglobin","Measured or estimated glucose",["Blood glucose","Hemoglobin A1c","Estimated Average Glucose"],"https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/","Measures glucose concentration at the time the blood sample was collected.","Glucose is a snapshot; A1c and estimated average glucose summarize a longer period, with limitations related to red cell turnover.","How do the snapshot and longer-term measures fit together, considering collection conditions?"],"hemoglobin a1c":["Glucose metabolism","Energy availability and time","Glucose in blood","Cells and hemoglobin","Measured or estimated glucose",["Blood glucose","Hemoglobin A1c","Estimated Average Glucose"],"https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/","Measures the percentage of hemoglobin with glucose attached, reflecting blood glucose exposure over roughly two to three months.","Glucose is a snapshot; A1c and estimated average glucose summarize a longer period, with limitations related to red cell turnover.","How do the snapshot and longer-term measures fit together, considering collection conditions?"],"estimated average glucose":["Glucose metabolism","Energy availability and time","Glucose in blood","Cells and hemoglobin","Measured or estimated glucose",["Blood glucose","Hemoglobin A1c","Estimated Average Glucose"],"https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/","An average glucose estimate derived from the A1c result; it is not a separate direct glucose measurement.","Glucose is a snapshot; A1c and estimated average glucose summarize a longer period, with limitations related to red cell turnover.","How do the snapshot and longer-term measures fit together, considering collection conditions?"],"total cholesterol":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Measures cholesterol carried by the different lipoprotein particles in blood.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"hdl cholesterol":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Measures cholesterol carried by high-density lipoprotein particles.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"ldl cholesterol":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Measures or estimates cholesterol carried in low-density lipoprotein particles.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"non-hdl cholesterol":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Total cholesterol minus HDL cholesterol; represents cholesterol carried by non-HDL particles.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"hdl/total cholesterol ratio":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Compares HDL cholesterol with total cholesterol, using the laboratory's reported ratio definition.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"triglycerides":["Lipid transport","Fats carried in blood","Lipoproteins","Circulating lipids","Tissue transport",["Total cholesterol","HDL cholesterol","LDL cholesterol","Non-HDL cholesterol","HDL/Total cholesterol ratio","Triglycerides"],"https://medlineplus.gov/lab-tests/cholesterol-levels/","Measures a type of fat transported in blood and used or stored for energy.","Different lipid measures describe different carriers and types of fat. A clinician considers them alongside overall cardiovascular risk.","What do these lipid measurements tell us when considered as a panel?"],"tsh":["Endocrinology","Hormone feedback","Pituitary gland","TSH signal","Thyroid gland",["TSH"],"https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/","Thyroid-stimulating hormone: measures a pituitary signal that regulates thyroid hormone production.","TSH is a regulatory signal, not a direct measurement of thyroid hormone itself.","Would thyroid hormone results or other information help explain this signal?"],"vitamin b12 (cobalamin)":["Vitamins","Cell renewal and nerve function","Nutrient availability","Cells","Blood sample",["Vitamin B12 (cobalamin)","Folate","MCV","Hemoglobin"],"https://medlineplus.gov/lab-tests/vitamin-b-test/","Measures circulating vitamin B12, needed for normal nerve function and formation of blood cells.","B12 and folate contribute to cell renewal; blood levels and red cell indices provide different information.","How should vitamin levels and red cell measurements be understood together?"],"folate":["Vitamins","Cell renewal and nerve function","Nutrient availability","Cells","Blood sample",["Vitamin B12 (cobalamin)","Folate","MCV","Hemoglobin"],"https://medlineplus.gov/lab-tests/vitamin-b-test/","Measures vitamin B9, needed for DNA synthesis and production of new cells.","B12 and folate contribute to cell renewal; blood levels and red cell indices provide different information.","How should vitamin levels and red cell measurements be understood together?"],"vitamin d":["Vitamin D regulation","Mineral and bone physiology","Skin and diet","Liver and kidneys","Calcium regulation",["Vitamin D","Calcium","Phosphate","Magnesium, Blood"],"https://medlineplus.gov/lab-tests/vitamin-d-test/","Measures circulating vitamin D, usually 25-hydroxyvitamin D; confirm the specific form on the laboratory report.","Vitamin D helps regulate calcium absorption and bone mineral physiology.","Which form of vitamin D was measured, and how does it relate to the mineral results?"]};
function hbLabReference(range,value){
 var raw=String(range||"").trim(),lower=[],upper=[],m,pattern=/([<>]=?|≤|≥)\s*(-?\d+(?:\.\d+)?)/g;
 while((m=pattern.exec(raw))){var op=m[1].replace("≤","<=").replace("≥",">="),item={value:Number(m[2]),strict:op.length===1};(op[0]==="<"?upper:lower).push(item);}
 if(!lower.length&&!upper.length){m=raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*[-–—]\s*(-?\d+(?:\.\d+)?)(?:\s|$)/);if(m){lower.push({value:Number(m[1]),strict:false});upper.push({value:Number(m[2]),strict:false});}}
 var lo=lower.length?lower[0].value:null,hi=upper.length?upper[0].value:null;
 if((lo===null&&hi===null)||!Number.isFinite(value)||lower.some(function(x){return x.value!==lo;})||upper.some(function(x){return x.value!==hi;})||(lo!==null&&hi!==null&&lo>hi))return {label:raw?"Reference not automatically comparable":"No reference interval recorded",comparison:"",lo:null,hi:null,raw:raw};
 var boundary=(lo!==null&&value===lo&&lower.some(function(x){return x.strict;})&&lower.some(function(x){return !x.strict;}))||(hi!==null&&value===hi&&upper.some(function(x){return x.strict;})&&upper.some(function(x){return !x.strict;}));
 var below=lo!==null&&(value<lo||(value===lo&&lower.every(function(x){return x.strict;}))),above=hi!==null&&(value>hi||(value===hi&&upper.every(function(x){return x.strict;})));
 var label=boundary?"At the reported boundary":below?"Below the recorded lower bound":above?"Above the recorded upper bound":"Within the recorded reference bounds";
 var lowerSign=lower.every(function(x){return x.strict;})?">": "≥",upperSign=upper.every(function(x){return x.strict;})?"<":"≤";
 return {label:label,comparison:lo!==null&&hi!==null?lo+" – "+hi:lo!==null?lowerSign+" "+lo:upperSign+" "+hi,lo:lo,hi:hi,raw:raw,boundary:boundary,outside:below||above};
}
/* Educational models of possible effects. No simulated clinical findings or diagnoses. */
function hbEffectTopic(name,ref){
 var key=name.toLowerCase().trim(),guide=hbLabGuides[key],group=guide?guide[0]:"Other laboratory results",lower=ref.label.indexOf("Below")===0,upper=ref.label.indexOf("Above")===0;
 var iron=["ferritin","iron","iron saturation","tibc","transferrin","hemoglobin","hematocrit","red blood cells","mcv","mch","mchc","rdw"];
 if(iron.includes(key)&&(lower||upper&&["tibc","rdw"].includes(key))){
  var direct=lower&&key==="hemoglobin",signal=lower&&["iron","iron saturation","ferritin"].includes(key);
  return {title:"Oxygen delivery & iron",route:"oxygen",steps:["Iron availability","Red-cell hemoglobin","Oxygen delivery to tissues"],biology:direct?"Hemoglobin transports oxygen. If its concentration is low enough to impair oxygen delivery, tissues may receive less oxygen.":signal?"Iron is needed to make hemoglobin. If iron availability is insufficient over time, hemoglobin production may be affected.":"This measurement is a clue to red-cell structure or iron handling. It does not by itself measure the oxygen delivered to your tissues.",experience:"If insufficient iron progresses to iron-deficiency anemia, possible experiences include fatigue, lightheadedness, breathlessness or cold hands and feet; some people have no symptoms.",limit:"The animated pathway is a teaching model, not a measurement of oxygen delivery or confirmation of anemia.",source:"https://www.nhlbi.nih.gov/health/anemia/iron-deficiency-anemia"};
 }
 if(key==="c-reactive protein (crp)"||key==="sed rate")return {title:"Inflammatory signaling",route:"systemic",steps:["Immune response","Circulating signals","Laboratory marker"],biology:key==="sed rate"?"ESR measures how quickly red cells settle in a tube. In inflammatory conditions, changes in blood proteins can make them settle faster.":"CRP is made by the liver in response to inflammatory signals. A higher value can reflect inflammation somewhere in the body.",experience:"The underlying inflammatory process may be associated with symptoms, but CRP and ESR do not directly cause or explain a particular symptom.",limit:"This result cannot identify the location or cause of inflammation. The moving pathway represents circulation, not a marked site of inflammation.",source:key==="sed rate"?"https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/":"https://medlineplus.gov/ency/article/003356.htm"};
 if(group==="Electrolytes"||group==="Mineral regulation")return {title:"Cell signaling & mineral balance",route:"systemic",steps:["Dissolved minerals","Cell membranes","Nerve & muscle activity"],biology:"Electrolytes support electrical signaling, fluid balance and muscle activity.",experience:"Some clinically important electrolyte imbalances may be associated with weakness, cramps or tingling. Which effects are possible depends on the specific mineral, direction and degree of change.",limit:"This result alone cannot establish a symptom or show an electrical disturbance in your body.",source:"https://medlineplus.gov/lab-tests/electrolyte-panel/"};
 if(group==="Immunology"||group==="Immune proteins")return {title:"Immune surveillance",route:"systemic",steps:["Bone marrow / immune tissues","Circulating immune components","Defense"],biology:"Immune cells and proteins participate in recognizing and responding to foreign substances and injury.",experience:"An isolated count or proportion does not reliably predict how you feel or how well your immune system is working.",limit:"No infection, immune condition or specific location is inferred.",source:guide[6]};
 if(group==="Hemostasis")return {title:"Clot formation",route:"systemic",steps:["Blood vessel","Platelets","Clot formation"],biology:"Platelets help stop bleeding at injured vessels. The count and average platelet size measure different properties.",experience:"The individual number or size does not establish whether bleeding or clotting is impaired.",limit:"The animation is ordinary circulation. It does not depict a clot or injury.",source:guide[6]};
 return {title:group,route:"none",steps:guide?[guide[2],guide[3],guide[4]]:["Sample","Measurement","Clinical interpretation"],biology:guide?guide[8]:"A laboratory measurement is one piece of clinical information.",experience:"This marker needs individual context before a possible symptom can be connected to it.",limit:"A specific effect animation is not yet available; no organ dysfunction is inferred.",source:guide?guide[6]:"https://medlineplus.gov/lab-tests/"};
}
function hbEffectCopy(root,item){
 var t=hbEffectTopic(item.name,item.ref),steps=hbEl("div","hb-effect-steps");root.append(hbEl("h4","hb-effect-title",t.title),hbEl("p","hb-effect-measure",item.name+" · "+item.value+" "+item.unit+" · "+item.ref.label),hbEl("small","hb-effect-date",new Date(item.date).toISOString().slice(0,10)),hbEl("p","hb-effect-biology",t.biology));
 t.steps.forEach(function(s,i){if(i)steps.append(hbEl("span","hb-effect-arrow","→"));steps.append(hbEl("span",null,s));});root.append(steps,hbEl("h5",null,"What you might experience"),hbEl("p","hb-effect-experience",t.experience),hbEl("p","hb-effect-limit",t.limit));var link=hbEl("a","hb-atlas-source","Read the clinical education source");link.href=t.source;link.target="_blank";link.rel="noopener noreferrer";root.append(link);return t;
}
function hbLatestOutside(records){
 var byKey=new Map();records.forEach(function(r){var c=hbContent(r),name=String(c.biomarker||"").trim(),unit=String(c.result_unit||"").trim(),date=Date.parse(c.date),value=Number(c.result_value);if(!name||!unit||c.result_value==null||String(c.result_value).trim()===""||!Number.isFinite(value)||!Number.isFinite(date))return;var key=JSON.stringify([name.toLowerCase(),unit]),prev=byKey.get(key);if(!prev||date>prev.date)byKey.set(key,{key:key,name:name,unit:unit,date:date,value:value,ref:hbLabReference(c.reference_interval,value)});});return Array.from(byKey.values()).filter(function(x){return x.ref.outside&&!x.ref.boundary;}).sort(function(a,b){return a.name.localeCompare(b.name);});
}
function hbLabLesson(g,p,series,open){
 var d=hbLabGuides[g.name.toLowerCase().trim()],wrap=hbEl("article","hb-lab-study"),hero=hbEl("div","hb-lab-study-hero"),intro=hbEl("div","hb-lab-intro"),result=hbEl("div","hb-lab-study-result"),ref=hbLabReference(p.range,p.value);
 var plateGroups=["Hematology","Immunology","Hemostasis","Iron metabolism","Inflammation","Immune proteins","Renal physiology","Electrolytes","Mineral regulation","Hepatic physiology","Glucose metabolism","Lipid transport","Endocrinology","Vitamins","Vitamin D regulation"],plateIndex=d?plateGroups.indexOf(d[0]):15;if(plateIndex<0)plateIndex=15;var figure=hbEl("figure","hb-lab-plate"),art=hbEl("div","hb-lab-plate-art");art.style.setProperty("--plate-x",((plateIndex%4)*100/3)+"%");art.style.setProperty("--plate-y",(Math.floor(plateIndex/4)*100/3)+"%");art.setAttribute("aria-hidden","true");figure.append(art,hbEl("figcaption",null,"Conceptual illustration · "+(d?d[0]:"Laboratory science")));intro.append(hbEl("small","hb-lab-subtitle",d?d[1]:"Laboratory science"),hbEl("h4",null,g.name),hbEl("p",null,d?d[7]:"No curated explanation is available for this marker yet. You can still review the source result and its reference range."));
 result.append(hbEl("small",null,"Your latest recorded result"),hbEl("div","hb-lab-numeric",String(p.value)+" "+g.unit),hbEl("span","hb-lab-date",new Date(p.date).toISOString().slice(0,10)),hbEl("strong","hb-lab-compare",ref.label));
 if(ref.comparison)result.append(hbEl("span","hb-lab-ref-summary","Lab reference: "+ref.comparison+" "+g.unit));
 if(ref.lo!==null&&ref.hi!==null&&ref.hi>ref.lo){var width=ref.hi-ref.lo,min=Math.min(ref.lo-width*.3,p.value-width*.05),max=Math.max(ref.hi+width*.3,p.value+width*.05),scale=function(v){return 100*(v-min)/(max-min);},track=hbEl("div","hb-lab-study-track"),band=hbEl("span","hb-lab-study-band"),dot=hbEl("span","hb-lab-study-dot");band.style.left=scale(ref.lo)+"%";band.style.width=(scale(ref.hi)-scale(ref.lo))+"%";dot.style.left=scale(p.value)+"%";track.append(band,dot);track.setAttribute("role","img");track.setAttribute("aria-label","Your result "+p.value+" "+g.unit+"; reported interval "+ref.comparison);var bounds=hbEl("div","hb-lab-range-bounds"),low=hbEl("span",null,String(ref.lo)),high=hbEl("span",null,String(ref.hi));low.style.left=scale(ref.lo)+"%";high.style.left=scale(ref.hi)+"%";bounds.append(low,high);result.append(track,bounds,hbEl("small","hb-lab-range-key","Shaded interval: lab reference · Burgundy marker: your result"));}
 if(ref.raw){var details=hbEl("details","hb-lab-original-range");details.append(hbEl("summary",null,"Original reported reference"),hbEl("p",null,ref.raw));result.append(details);}
 hero.append(figure,intro,result);wrap.append(hero);if(ref.outside&&!ref.boundary){var effect=hbEl("details","hb-effect-lesson");effect.append(hbEl("summary",null,"Explore possible effects in the body"));var effectsBody=hbEl("div","hb-effect-copy");hbEffectCopy(effectsBody,{name:g.name,unit:g.unit,value:p.value,date:p.date,ref:ref});effect.append(effectsBody);wrap.append(effect);}
 if(d){var biology=hbEl("section","hb-lab-biology-explanation");biology.append(hbEl("h5",null,"Why it matters"),hbEl("p",null,d[8]));var pathway=hbEl("div","hb-lab-study-path");[d[2],d[3],d[4]].forEach(function(t,i){if(i)pathway.append(hbEl("span","hb-lab-study-arrow","→"));var step=hbEl("span","hb-lab-study-step");step.append(hbEl("span","hb-lab-path-label",t));pathway.append(step);});biology.append(pathway);wrap.append(biology);
 var related=hbEl("div","hb-lab-related"),seen=new Set();d[5].forEach(function(name){if(name.toLowerCase()===g.name.toLowerCase())return;var hits=Array.from(series.entries()).filter(function(e){return e[1].name.toLowerCase()===name.toLowerCase();});hits.forEach(function(hit){if(seen.size>=5||seen.has(hit[0]))return;seen.add(hit[0]);var x=hit[1],last=x.points.slice().sort(function(a,b){return b.date-a.date;})[0],b=hbButton("",function(){open(hit[0]);},"hb-lab-related-link");b.append(hbEl("span",null,x.name+" ↗"),hbEl("strong",null,last.value+" "+x.unit),hbEl("small",null,new Date(last.date).toISOString().slice(0,10)));related.append(b);});});
 if(seen.size){wrap.append(hbEl("h5",null,"Related recorded results"),related);}
 var question=hbEl("div","hb-lab-question");question.append(hbEl("small",null,"A question for your clinician"),hbEl("p",null,d[9]));wrap.append(question);var link=hbEl("a","hb-atlas-source","Learn more · MedlinePlus");link.href=({"ferritin":"https://medlineplus.gov/lab-tests/ferritin-blood-test/","mcv":"https://medlineplus.gov/lab-tests/mcv-mean-corpuscular-volume/","rdw":"https://medlineplus.gov/lab-tests/rdw-red-cell-distribution-width/","c-reactive protein (crp)":"https://medlineplus.gov/ency/article/003356.htm","anion gap":"https://medlineplus.gov/lab-tests/anion-gap-blood-test/","estimated average glucose":"https://medlineplus.gov/ency/patientinstructions/000966.htm","magnesium, blood":"https://medlineplus.gov/lab-tests/magnesium-blood-test/","phosphate":"https://medlineplus.gov/lab-tests/phosphate-in-blood-test/"})[g.name.toLowerCase()]||d[6];link.target="_blank";link.rel="noopener noreferrer";wrap.append(link);
 }
 wrap.append(hbEl("p","hb-micro-disclaimer","A reference comparison is not a diagnosis or treatment recommendation. Results can be affected by collection conditions, laboratory methods and health context. Your clinician interprets them together."));
 return wrap;
}
function hbBloodBiology(root,series,open){
 var cbc="https://medlineplus.gov/lab-tests/complete-blood-count-cbc/",cmp="https://medlineplus.gov/lab-tests/comprehensive-metabolic-panel-cmp/";
 var cells=[
 {name:"Red blood cell",term:"Erythrocyte",kind:"red",heading:"Oxygen transport",description:"The flexible biconcave disc carries oxygen using hemoglobin. Red cell size, number and hemoglobin content are measured separately.",measure:/red blood|\brbc\b|hemoglobin|haemoglobin|hematocrit|haematocrit|\bmcv\b|\bmchc?\b|\brdw\b|reticulocyte|ferritin|iron|\btibc\b|transferrin/i,source:cbc,terms:[["RBC","Number of red cells"],["Hemoglobin","Oxygen-carrying protein"],["Hematocrit","Fraction of blood occupied by red cells"],["MCV","Average red cell volume"],["MCH","Average hemoglobin per red cell"],["RDW","Variation in red cell size"]]},
 {name:"White blood cell",term:"Leukocyte",kind:"white",heading:"Immune defense",description:"White cells participate in immune defense. A differential counts their different types, including neutrophils, lymphocytes and monocytes.",measure:/white blood|\bwbc\b|neutrophil|lymphocyte|monocyte|eosinophil|basophil|granulocyte|\bneut\b|\blymph\b|\bmono\b|\beos\b/i,source:cbc,terms:[["WBC","Total white cell count"],["Neutrophils","Involved in innate immune defense"],["Lymphocytes","Support adaptive and innate immune responses"],["Monocytes","Can develop into macrophages"],["Differential","Relative or absolute quantities of cell types"]]},
 {name:"Platelet",term:"Thrombocyte",kind:"platelet",heading:"Hemostasis",description:"Platelets are cell fragments that help form a plug at injured blood vessels. Platelet count measures how many are present, not their full function.",measure:/platelet|\bplt\b|\bmpv\b/i,source:cbc,terms:[["Platelet count","Number of platelets"],["MPV","Average platelet volume"]]},
 {name:"Plasma",term:"Liquid component",kind:"plasma",heading:"Transport and chemistry",description:"The liquid portion of blood transports dissolved nutrients, proteins, hormones and electrolytes. Chemistry tests measure particular substances, often in serum or plasma.",measure:/glucose|calcium|sodium|potassium|chloride|bicarbonate|carbon dioxide|albumin|protein|globulin|bilirubin|creatinine|\bbun\b|urea|phosph|magnesium|alkaline|\balt\b|\bast\b|cholesterol|triglyceride|vitamin|\bpth\b|\bcrp\b|sed rate/i,source:cmp,terms:[["Glucose","Circulating sugar"],["Electrolytes","Dissolved charged minerals"],["Albumin","Major circulating protein"],["Creatinine","Waste molecule cleared by kidneys"]]}
 ];
 var microscope=hbEl("div","hb-microscope"),controls=hbEl("nav","hb-micro-nav"),field=hbEl("div","hb-micro-field"),flow=hbEl("div","hb-micro-flow"),caption=hbEl("div","hb-micro-caption"),lesson=hbEl("article","hb-micro-lesson"),pathways=hbEl("div","hb-blood-pathways");root.replaceChildren(microscope,pathways);
 var scene=hbEl("div","hb-micro-scene"),sceneHeader=hbEl("div","hb-micro-scene-header"),pause=hbButton("Pause motion",function(){paused=!paused;scene.classList.toggle("is-paused",paused);pause.textContent=paused?"Play motion":"Pause motion";pause.setAttribute("aria-pressed",String(paused));},"hb-micro-pause"),paused=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 pause.textContent=paused?"Play motion":"Pause motion";pause.setAttribute("aria-pressed",String(paused));scene.classList.toggle("is-paused",paused);
 sceneHeader.append(hbEl("span",null,"Bloodstream · simulated view"),pause);scene.append(sceneHeader,field,caption);field.append(flow);caption.append(hbEl("span",null,"Conceptual view · not to scale"),hbEl("span",null,"Select a cell to study it"));
 controls.setAttribute("aria-label","Blood microscope components");microscope.append(controls,scene,lesson);hbBloodPathways(pathways,series,open);
 var chosen=0,buttons=[],particles=[];
 function makeCell(kind){var cell=hbEl("span","hb-micro-cell hb-cell-"+kind);if(kind==="white"){cell.append(hbEl("i"),hbEl("i"),hbEl("i"));}return cell;}
 var layout=[[0,11,12,50,-12],[0,64,13,42,-4],[2,42,21,19,-8],[0,28,39,70,-1],[1,75,39,59,-9],[0,88,65,54,-5],[0,5,72,59,-10],[0,49,70,45,-3],[2,65,82,18,-6],[0,37,92,39,-15],[0,88,9,36,-14],[2,20,19,16,-13]];
 layout.forEach(function(p,i){var cell=hbButton("",function(){choose(p[0]);},"hb-flow-cell");cell.setAttribute("aria-label","Study "+cells[p[0]].name);cell.style.setProperty("--cell-x",p[1]+"%");cell.style.setProperty("--cell-y",p[2]+"%");cell.style.setProperty("--cell-size",p[3]+"px");cell.style.setProperty("--cell-delay",p[4]+"s");cell.style.setProperty("--cell-time",(15+i%5*2)+"s");cell.style.setProperty("--cell-tilt",(i%2?24:-18)+"deg");cell.append(makeCell(cells[p[0]].kind));flow.append(cell);particles.push(cell);});
 cells.forEach(function(c,i){var btn=hbButton(c.name,function(){choose(i);},"hb-micro-tab");controls.append(btn);buttons.push(btn);});
 function choose(i){chosen=i;var c=cells[i];buttons.forEach(function(b,k){b.setAttribute("aria-pressed",String(i===k));});lesson.replaceChildren();var hero=hbEl("div","hb-micro-hero"),portrait=hbEl("div","hb-micro-portrait hb-portrait-"+c.kind),copy=hbEl("div","hb-micro-copy");portrait.append(makeCell(c.kind));portrait.setAttribute("aria-hidden","true");copy.append(hbEl("small",null,c.heading),hbEl("h4",null,c.term),hbEl("p",null,c.description));hero.append(portrait,copy);lesson.append(hero);
 var title=hbEl("h5","hb-micro-subheading","Your matching results"),data=hbEl("div","hb-micro-results"),matches=Array.from(series.entries()).filter(function(entry){return c.measure.test(entry[1].name);});lesson.append(title,data);
 var visibleCount=6;function drawMatches(){data.replaceChildren();matches.slice(0,visibleCount).forEach(function(entry){var g=entry[1],p=g.points.slice().sort(function(a,b){return b.date-a.date;})[0],row=hbButton("",function(){open(entry[0]);},"hb-micro-result");var desc=hbEl("div","hb-micro-result-name");desc.append(hbEl("strong",null,g.name),hbEl("small",null,new Date(p.date).toISOString().slice(0,10)+(p.range?" · Ref "+p.range:"")));var value=hbEl("div","hb-micro-result-value");value.append(hbEl("strong",null,String(p.value)),hbEl("small",null,g.unit));row.append(desc,value,hbEl("span","hb-micro-result-arrow","›"));data.append(row);});if(!matches.length)data.append(hbEl("p","hb-detail","No matching recorded results yet."));if(matches.length>6){var more=hbButton(visibleCount<matches.length?"Show all "+matches.length+" matching results":"Show fewer results",function(){visibleCount=visibleCount<matches.length?matches.length:6;drawMatches();},"hb-micro-more");data.append(more);}}drawMatches();
 var terms=hbEl("details","hb-micro-glossary"),summary=hbEl("summary",null,"What the tests measure"),dl=hbEl("dl");c.terms.forEach(function(t){dl.append(hbEl("dt",null,t[0]),hbEl("dd",null,t[1]));});terms.append(summary,dl);lesson.append(terms);var link=hbEl("a","hb-atlas-source","Study reference · MedlinePlus");link.href=c.source;link.target="_blank";link.rel="noopener noreferrer";lesson.append(link,hbEl("p","hb-micro-disclaimer","Educational illustration, not a live sample or diagnosis. Recorded results retain their original units and reference intervals."));
 }
 choose(0);
 return {show:function(view){var isMicro=view==="Microscope";microscope.hidden=!isMicro;pathways.hidden=isMicro;if(!isMicro)scene.classList.add("is-paused");else scene.classList.toggle("is-paused",paused);}};
}
function hbBloodPathways(root,series,open){
 var systems=[
  {name:"Oxygen transport",className:"oxygen",steps:[["Iron","Iron enters circulation"],["Transferrin","Carries iron to cells"],["Hemoglobin","Red cells deliver oxygen"]],tests:["Iron","Iron saturation","Ferritin","Hemoglobin","TIBC"],note:"Ferritin reflects iron stores; transferrin saturation reflects occupied iron-binding sites. Hemoglobin carries oxygen.",source:"https://medlineplus.gov/lab-tests/iron-tests/"},
  {name:"Inflammation",className:"immune",steps:[["Immune signals","Inflammatory response"],["Liver","Produces CRP"],["Red cells","Sedimentation rate reflects settling"]],tests:["C-Reactive Protein (CRP)","Sed Rate","White blood cells"],note:"CRP and ESR are nonspecific signals. They cannot identify the location or cause of inflammation on their own.",source:"https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/"},
  {name:"Calcium regulation",className:"mineral",steps:[["Parathyroids","PTH regulates blood calcium"],["Kidneys / gut / bone","Adjust calcium availability"],["Circulation","Calcium supports nerves and muscles"]],tests:["Calcium","Vitamin D","Phosphate","Magnesium, Blood","PTH"],note:"PTH, vitamin D and calcium are related. A missing PTH value is not an abnormal result; interpret measurements together with the clinician.",source:"https://medlineplus.gov/lab-tests/parathyroid-hormone-pth-test/"}
 ];
 var nav=hbEl("nav","hb-care-filter"),view=hbEl("div","hb-biology-view");root.append(nav,view);
 function draw(i){view.replaceChildren();var sys=systems[i];Array.from(nav.children).forEach(function(b,k){b.setAttribute("aria-pressed",String(i===k));});
  var flow=hbEl("div","hb-biology-flow "+sys.className);sys.steps.forEach(function(step,k){var node=hbEl("div","hb-biology-node"),art=hbEl("span","hb-biology-symbol symbol-"+k);art.setAttribute("aria-hidden","true");node.append(art,hbEl("strong",null,step[0]),hbEl("small",null,step[1]));flow.append(node);if(k<sys.steps.length-1){var arrow=hbEl("span","hb-biology-arrow","→");arrow.setAttribute("aria-hidden","true");flow.append(arrow);}});view.append(flow);
  var data=hbEl("div","hb-biology-data");sys.tests.forEach(function(name){var hit=Array.from(series.entries()).find(function(x){return x[1].name.toLowerCase()===name.toLowerCase();});if(!hit)return;var group=hit[1],p=group.points.slice().sort(function(a,b){return b.date-a.date;})[0],b=hbButton("",function(){open(hit[0]);},"hb-biology-result");b.append(hbEl("small",null,name),hbEl("strong",null,p.value+" "+group.unit),hbEl("span",null,new Date(p.date).toISOString().slice(0,10)));data.append(b);});view.append(data,hbEl("p","hb-detail",sys.note));var link=hbEl("a","hb-atlas-source","Biology reference · MedlinePlus");link.href=sys.source;link.target="_blank";link.rel="noopener noreferrer";view.append(link);
 }systems.forEach(function(sys,i){nav.append(hbButton(sys.name,function(){draw(i);},"hb-care-filter-link"));});draw(0);
}
function hbRegionInsight(r,region){var c=hbContent(r);return c.region_insights&&typeof c.region_insights==="object"?c.region_insights[region]:null;}
function renderAnatomyRoom(shell,records,chosen,sharedWithMe,uid,current,ensureSpace,draw,navigateHealth){
 var assets={Surface:{Front:"Front body clothed.webp",Side:"Side body clothed.webp",Back:"Back clothed.webp"},Muscles:{Front:"Front Muscles.webp",Side:"Side Muscles, Bones, Organs.webp",Back:"Back Muscles .webp"},Bones:{Front:"Front Bones.webp",Side:"Side Muscles, Bones, Organs.webp",Back:"Back Bones.webp"},Organs:{Front:"Front Organs Full Body.webp",Side:"Side Muscles, Bones, Organs.webp"},Circulation:{Front:"Front Circulatory.webp"}};
 var explorer=hbEl("section","hb-anatomy hb-atlas-v2"),layers=hbEl("div","hb-layer-tabs"),angles=hbEl("div","hb-angle-tabs"),stage=hbEl("div","hb-atlas"),nav=hbEl("nav","hb-atlas-nav"),visual=hbEl("div","hb-atlas-visual"),figure=hbEl("div","hb-atlas-figure"),img=hbEl("img","hb-atlas-image"),markers=hbEl("div","hb-atlas-markers"),detail=hbEl("div","hb-atlas-detail"),note=hbEl("p","hb-atlas-note");
 var art=hbEl("div","hb-atlas-art"),lens=hbEl("div","hb-atlas-lens"),inside=hbEl("img","hb-atlas-inside");lens.append(inside);art.append(img,lens);lens.hidden=true;inside.alt="";lens.setAttribute("aria-hidden","true");
 var organIndex=Number(healthNav.organIndex)||0,revealWanted=true,revealActive=false,request=0,layer=healthNav.layer||"Surface",view=healthNav.view||"Front",selected=sharedWithMe?null:healthNav.region,regionsVisible=false,zoomed=false,loading=false,cache={};
 if(!assets[layer])layer="Surface";if(!assets[layer][view])view="Front";
 var regionToggle=hbButton("Show regions",function(){setRegions(!regionsVisible);},"hb-region-toggle"),detailToggle=hbButton("Choose region",function(){if(!detail.hidden)closeRegion();else showRegion(null);},"hb-region-toggle"),zoomToggle=hbButton("Zoom out",function(){zoomed=!zoomed;renderFocus();},"hb-region-toggle");
 var circulationRecord=records.find(function(r){return hbCategory(r)==="Anatomy Assets"&&hbContent(r).asset_key==="circulation-front";}),circulationUploadBusy=false;
 var atlasActions=hbEl("div","hb-atlas-actions");var revealToggle=hbButton("Reveal inside",function(){if(layer==="Surface"){layer="Muscles";revealWanted=true;}else revealWanted=!revealWanted;refresh();},"hb-region-toggle hb-reveal-toggle");revealToggle.hidden=true;var bloodworkLink=hbButton("Bloodwork →",function(){if(current())navigateHealth("binder","Medical History","Laboratory");},"hb-region-toggle");bloodworkLink.hidden=true;var effectOpen=false,effectPaused=window.matchMedia("(prefers-reduced-motion: reduce)").matches,effectMarker=null,effectList=sharedWithMe?[]:hbLatestOutside(records),effectOverlay=hbEl("div","hb-effect-overlay"),effectButton=hbButton("Possible effects",function(){if(effectOpen){closeRegion();return;}effectOpen=true;selected=null;healthNav.region=null;zoomed=false;regionsVisible=false;detail.hidden=false;renderEffect();renderFocus();},"hb-region-toggle");effectButton.hidden=true;effectOverlay.hidden=true;effectOverlay.setAttribute("aria-hidden","true");atlasActions.append(regionToggle,detailToggle,zoomToggle,revealToggle,bloodworkLink,effectButton);
 shell.append(explorer);explorer.append(layers,stage);stage.append(angles,nav,visual,detail,atlasActions,note);visual.append(figure);figure.append(art,markers,effectOverlay);img.hidden=true;img.alt="Private illustrative anatomy";note.setAttribute("role","status");regionToggle.hidden=true;zoomToggle.hidden=true;detail.hidden=true;
 figure.addEventListener("click",function(e){if(effectOpen)return;if(e.target===img||e.target===figure||e.target===art||e.target===inside||e.target===lens){if(selected){closeRegion();}else if(regionsVisible&&!img.hidden){var rect=figure.getBoundingClientRect(),nearest=null,distance=26;availablePoints().forEach(function(p){var d=Math.hypot(e.clientX-(rect.left+rect.width*p[1]/100),e.clientY-(rect.top+rect.height*p[2]/100));if(d<distance){distance=d;nearest=p;}});if(nearest)showRegion(nearest[0]);else setRegions(false);}else setRegions(true);}});
 [["Movement","Physical Performance","↗"],["Cycle","Cycle & Hormonal Health","◐"],["Mind","Mental & Emotional Health","✧"],["Nutrition","Nutrition & Supplements","♧"]].forEach(function(pair){var b=hbButton("",function(){if(!current())return;navigateHealth("binder",pair[1]);},"hb-atlas-nav-link");var mark=hbEl("span","hb-atlas-nav-symbol",pair[2]);mark.setAttribute("aria-hidden","true");b.append(mark,hbEl("span",null,pair[0]));nav.append(b);});
 // Landmark coordinates are normalized to each inspected plate, not clinical measurements.
 var points={
 Front:[["Head & neck",50,16],["Right shoulder",33,26],["Left shoulder",69,26],["Chest",50,32],["Abdomen",50,43],["Pelvis",50,51],["Right arm",32,43],["Left arm",69,43],["Right hand",40,62],["Left hand",56,62],["Right thigh",43,66],["Left thigh",57,66],["Right knee",46,76],["Left knee",57,76],["Right lower leg",47,86],["Left lower leg",57,86],["Right ankle & foot",46,95],["Left ankle & foot",58,95]],
 Back:[["Head & neck",50,17],["Upper back",50,33],["Lower back",50,41],["Right shoulder",68,29],["Left shoulder",32,29],["Right hip",59,52],["Left hip",41,52],["Right thigh",59,64],["Left thigh",41,64],["Right knee",58,74],["Left knee",42,74],["Right lower leg",58,84],["Left lower leg",42,84],["Right ankle & foot",58,93],["Left ankle & foot",42,93]],
 Side:[["Head & neck",53,17],["Chest",57,32],["Abdomen",57,43],["Back",43,36],["Pelvis",50,54],["Arms & hands",50,47],["Legs & feet",50,75]]
 };
 var plates={
 Front:[["Head & neck",50,17],["Right shoulder",33,26],["Left shoulder",67,26],["Chest",50,28],["Abdomen",50,42],["Pelvis",50,49],["Right arm",29,41],["Left arm",71,41],["Right hand",26,57],["Left hand",74,57],["Right thigh",41,63],["Left thigh",59,63],["Right knee",42,72],["Left knee",58,72],["Right lower leg",42,82],["Left lower leg",58,82],["Right ankle & foot",42,94],["Left ankle & foot",58,94]],
 Back:[["Head & neck",50,16],["Upper back",50,30],["Lower back",50,40],["Right shoulder",66,25],["Left shoulder",34,25],["Right hip",59,50],["Left hip",41,50],["Right thigh",59,64],["Left thigh",41,64],["Right knee",58,73],["Left knee",42,73],["Right lower leg",57,83],["Left lower leg",43,83],["Right ankle & foot",57,94],["Left ankle & foot",43,94]]
 };
 // Study cards for illustrated organs. Coordinates are artwork landmarks, never clinical localization.
 var digestiveSource="https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",pelvicSource="https://www.training.seer.cancer.gov/anatomy/reproductive/female/tract.html";
 var organStudies={
  "Abdomen":[
   {name:"Liver",description:"Makes bile and processes nutrients arriving from digestion.",source:digestiveSource,plate:[40,48],surface:[45,39],rx:13,ry:5.5},
   {name:"Gallbladder",description:"Stores and releases bile to help digest fats.",source:digestiveSource,plate:[42,53],surface:[46,41],rx:9,ry:4.5},
   {name:"Stomach",description:"Mixes food with acid and enzymes before it passes into the small intestine.",source:digestiveSource,plate:[57,52],surface:[55,40],rx:12,ry:5.5},
   {name:"Small intestine",description:"Breaks down food further and absorbs most nutrients.",source:digestiveSource,plate:[51,67],surface:[50,45],rx:14,ry:6.5},
   {name:"Large intestine",description:"Absorbs water and helps form stool.",source:digestiveSource,plate:[50,65],surface:[50,45],rx:15,ry:7}
  ],
  "Pelvis":[
   {name:"Uterus",description:"Muscular reproductive organ; its inner lining changes across the menstrual cycle.",source:pelvicSource,plate:[50,85],surface:[50,51],rx:12,ry:5.5},
   {name:"Ovaries & fallopian tubes",description:"Ovaries release egg cells; the tubes carry egg cells toward the uterus.",source:"https://medlineplus.gov/ency/presentations/100131_1.htm",plate:[50,81],surface:[50,50],rx:15,ry:5}
  ],
  "Chest":[
   {name:"Heart",description:"Circulates blood, delivering oxygen and nutrients throughout the body.",source:"https://www.nhlbi.nih.gov/health/heart",plate:[50,38],surface:[51,32],rx:9,ry:5},
   {name:"Lungs",description:"Transfer oxygen to the blood and remove carbon dioxide during breathing.",source:"https://www.nhlbi.nih.gov/health/lungs",plate:[50,36],surface:[50,32],rx:17,ry:7}
  ]
 };
 function organStudy(){var list=layer==="Organs"&&organStudies[selected];if(!list)return null;organIndex=Math.max(0,Math.min(organIndex,list.length-1));return list[organIndex];}
 function organPlate(){var o=organStudy();return view==="Front"&&!!(o&&o.plate);}
 function organPair(){var o=organStudy();return organPlate()?{surface:[selected,o.surface[0],o.surface[1]],plate:[selected,o.plate[0],o.plate[1]]}:null;}
 // Restrict the feathered reveal to regions with visually matched local landmarks.
 function revealPair(region){
  if(!region||sharedWithMe||!plates[view]||!/chest|abdomen|pelvis|thigh|knee|lower leg|hip|back|shoulder/i.test(region))return null;
  var surface=points[view].find(function(p){return p[0]===region;}),plate=plates[view].find(function(p){return p[0]===region;});
  return surface&&plate?{surface:surface,plate:plate}:null;
 }
 function revealEligible(){return layer==="Organs"?!!organPair():(layer==="Muscles"||layer==="Bones")&&!!revealPair(selected);}
 function useReveal(){return revealWanted&&revealEligible();}
 function alignLens(){
  var pair=layer==="Organs"?organPair():revealPair(selected);if(!pair)return;
  var p=pair.surface,q=pair.plate,scaleY=view==="Front"?.96:1,scaleX=view==="Front"?.85:1;
  var narrow=/thigh|knee|lower leg|shoulder/i.test(selected),rx=narrow?9:16,ry=/thigh|lower leg/i.test(selected)?9:6.5;if(layer==="Organs"){var o=organStudy();scaleX=.43;scaleY=.46;rx=o.rx;ry=o.ry;}
  lens.style.setProperty("--lens-x",p[1]+"%");lens.style.setProperty("--lens-y",p[2]+"%");lens.style.setProperty("--lens-rx",rx+"%");lens.style.setProperty("--lens-ry",ry+"%");
  inside.style.width=(100*scaleX)+"%";inside.style.height=(100*scaleY)+"%";inside.style.left=(p[1]-q[1]*scaleX)+"%";inside.style.top=(p[2]-q[2]*scaleY)+"%";
 }
 // Region-level teaching, not identification of a particular structure in the artwork.
 var education={
 "head & neck":["Brain, skull and neck","The skull protects the brain; the neck supports the head and carries nerves, blood vessels and the airway.","Neck muscles support and turn the head.","Skull and cervical vertebrae support and protect the head and neck.","The brain coordinates sensation, movement and many body functions."],
 "chest":["Thorax","The chest contains the rib cage, heart and lungs.","Chest and intercostal muscles contribute to upper-body motion and breathing.","Ribs, sternum and thoracic vertebrae form the protective chest framework.","The heart circulates blood; the lungs exchange oxygen and carbon dioxide."],
 "abdomen":["Abdominal region","The abdomen lies between the chest and pelvis.","Abdominal muscles help support the trunk and control movement.","The lumbar spine supports the trunk behind the abdomen.","Digestive organs include the stomach, liver and intestines."],
 "pelvis":["Pelvic region","The pelvis connects the trunk with the lower limbs.","Pelvic floor and hip muscles contribute to support and movement.","The pelvic bones form a ring with the sacrum.","The bladder and reproductive organs occupy parts of the pelvis."],
 "shoulder":["Shoulder complex","The shoulder is a mobile junction between the arm and torso.","The deltoid and rotator cuff help move and stabilize the shoulder.","The clavicle, scapula and upper humerus form the shoulder region."],
 "arm":["Upper limb","The arm and forearm position the hand for movement.","Biceps and triceps act at the elbow; forearm muscles help move the wrist and fingers.","The humerus, radius and ulna form the main arm and forearm bones."],
 "hand":["Hand and wrist","The hand combines touch, grip and fine movement.","Hand and forearm muscles work together to move the fingers.","Carpals, metacarpals and phalanges form the wrist and hand."],
 "hip":["Hip region","The hip connects the thigh to the pelvis.","Gluteal and hip flexor muscles help move and stabilize the hip.","The femoral head meets the pelvis at the hip joint."],
 "thigh":["Thigh · femoral region","The thigh spans from the hip to the knee.","The quadriceps straighten the knee; hamstrings help bend it. Adductors draw the thigh inward.","The femur is the long bone of the thigh."],
 "knee":["Knee joint","The knee connects the thigh and lower leg.","Quadriceps and hamstrings help control knee movement.","The femur, tibia and patella form the bony knee region."],
 "lower leg":["Lower leg","The lower leg lies between the knee and ankle.","Calf and front-of-shin muscles help move the ankle.","The tibia and fibula form the lower leg."],
 "ankle & foot":["Ankle and foot","The foot and ankle support standing and walking.","Lower-leg and foot muscles help control balance and foot movement.","Tarsals, metatarsals and phalanges form the foot."],
 "back":["Back and spine","The back supports the trunk and provides a base for movement.","Back muscles contribute to posture and trunk movement.","The vertebral column helps support the body and protect the spinal cord."],
 "whole body":["Whole body","The body is made up of connected systems that work together.","Skeletal muscles produce movement.","Bones provide support and protection.","Organ systems perform coordinated essential functions."]
 };
 function lesson(region){var key=(region||"whole body").toLowerCase().replace(/^(right|left|upper|lower) /,"");if(key==="arms & hands")key="arm";if(key==="legs & feet")key="lower leg";if(layer==="Circulation"){var circulationLessons={"head & neck":["Cerebral and cervical circulation","Blood vessels supply the head and neck. Carotid and vertebral arteries supply the brain."],chest:["Heart and major vessels","The heart pumps blood through the pulmonary and systemic circuits."],abdomen:["Abdominal circulation","Branches of the aorta supply the abdominal organs; veins return blood toward the heart."],pelvis:["Pelvic circulation","Iliac vessels supply and drain the pelvis and lower limbs."],shoulder:["Upper limb circulation","Arteries deliver blood to the upper limb; veins return it toward the heart."],arm:["Upper limb circulation","Arteries deliver blood to the upper limb; veins return it toward the heart."],hand:["Hand circulation","Small vessels supply the fingers and hand."],thigh:["Lower limb circulation","The femoral vessels carry blood through the thigh."],knee:["Knee circulation","Branches of the leg vessels supply tissues around the knee."],"lower leg":["Lower leg circulation","Arteries supply the calf and foot; veins return blood toward the heart."],"ankle & foot":["Foot circulation","Blood vessels supply the feet and toes."]};return circulationLessons[key]||["Cardiovascular system","The heart, arteries, veins and capillaries circulate blood throughout the body."];}
 var v=education[key]||education["whole body"],i={Surface:1,Muscles:2,Bones:3,Organs:4}[layer];return [v[0],v[i]||v[1]];}
 function live(){return current()&&explorer.isConnected;}
 var circulationPoints=[["Head & neck",50,16],["Right shoulder",34,26],["Left shoulder",66,26],["Chest",52,33],["Abdomen",50,43],["Pelvis",50,50],["Right arm",29,41],["Left arm",71,41],["Right hand",23,58],["Left hand",77,58],["Right thigh",42,63],["Left thigh",58,63],["Right knee",42,72],["Left knee",58,72],["Right lower leg",42,84],["Left lower leg",58,84],["Right ankle & foot",41,95],["Left ankle & foot",59,95]];
 function availablePoints(){if(layer==="Circulation")return circulationPoints;if(organPlate()&&!revealActive)return [["Chest",50,38],["Abdomen",50,63],["Pelvis",50,83]];var p=(layer!=="Surface"&&layer!=="Organs"&&!revealActive&&plates[view]?plates[view]:points[view])||[];return layer==="Organs"?p.filter(function(a){return ["Head & neck","Chest","Abdomen","Pelvis"].includes(a[0]);}):p;}
 function locationFor(region){if(region===selected&&organPlate()){var p=organPair();return revealActive?p.surface:p.plate;}return availablePoints().find(function(p){return p[0]===region;});}
 function renderEffect(){
 detail.replaceChildren();var head=hbEl("div","hb-effect-head");head.append(hbEl("small","hb-atlas-kicker","Living Biology"),hbEl("h4","hb-atlas-title","Possible effects"),hbEl("p","hb-effect-limit","Educational visualization of recorded results outside their reported bounds. Not a diagnosis, scan or prediction of your symptoms."));detail.append(head);
 if(!effectList.length){detail.append(hbEl("p","hb-detail","No comparable latest results outside their recorded bounds."));effectOverlay.replaceChildren();return;}
 var selector=hbEl("select","hb-atlas-region");selector.setAttribute("aria-label","Choose an out-of-range recorded result");effectList.forEach(function(x){var o=hbEl("option",null,x.name+" · "+(x.ref.label.indexOf("Below")===0?"below":"above")+" range");o.value=x.key;selector.append(o);});if(!effectMarker||!effectList.some(function(x){return x.key===effectMarker;}))effectMarker=effectList.find(function(x){return x.name.toLowerCase()==="iron saturation";})?.key||effectList[0].key;selector.value=effectMarker;selector.onchange=function(){effectMarker=selector.value;renderEffect();};detail.append(selector);
 var item=effectList.find(function(x){return x.key===effectMarker;}),copy=hbEl("div","hb-effect-copy"),topic=hbEffectCopy(copy,item);detail.append(copy);
 var pause=hbButton(effectPaused?"Play motion":"Pause motion",function(){effectPaused=!effectPaused;effectOverlay.classList.toggle("is-paused",effectPaused);pause.textContent=effectPaused?"Play motion":"Pause motion";pause.setAttribute("aria-pressed",String(effectPaused));},"hb-region-toggle");pause.setAttribute("aria-pressed",String(effectPaused));pause.hidden=topic.route==="none";var action=hbEl("div","hb-effect-actions");action.append(pause,hbButton("Study this result →",function(){if(current())navigateHealth("binder","Medical History","Laboratory",item.key);},"hb-region-toggle"));detail.append(action);
 effectOverlay.replaceChildren();effectOverlay.className="hb-effect-overlay hb-effect-"+topic.route+(effectPaused?" is-paused":"");
 if(topic.route!=="none"){var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 100 200");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("aria-hidden","true");var paths=topic.route==="oxygen"?["M52 68 Q48 48 50 22","M52 68 Q38 60 28 52 Q24 80 23 115","M52 68 Q64 60 72 52 Q77 82 77 115","M52 68 Q53 99 50 113 Q41 142 41 186","M52 68 Q53 99 50 113 Q59 144 59 186"]:["M50 24 Q49 48 52 68 Q51 100 50 113 Q41 145 41 186","M52 68 Q67 55 72 57 L77 115","M52 68 Q35 55 28 57 L23 115","M50 113 Q59 146 59 186"];paths.forEach(function(d,i){var path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d",d);path.setAttribute("class","hb-effect-flow");path.style.animationDelay=(-i*.4)+"s";svg.append(path);});effectOverlay.append(svg);}
 }
 function renderFocus(){if(layer!=="Circulation"&&effectOpen){effectOpen=false;detail.hidden=true;}effectOverlay.hidden=!effectOpen||loading||img.hidden||sharedWithMe;effectButton.hidden=layer!=="Circulation"||sharedWithMe;detailToggle.hidden=effectOpen;effectButton.setAttribute("aria-pressed",String(effectOpen));effectButton.textContent=effectOpen?"Close effects":"Possible effects";bloodworkLink.hidden=layer!=="Circulation";explorer.classList.toggle("hb-detail-open",!detail.hidden);var p=selected&&locationFor(selected),focus=!!(zoomed&&p&&!img.hidden&&!sharedWithMe);figure.classList.toggle("hb-atlas-zoom",focus);explorer.classList.toggle("hb-atlas-focused",focus);if(p){figure.style.setProperty("--focus-x",p[1]+"%");figure.style.setProperty("--focus-y",p[2]+"%");}revealToggle.hidden=!selected||img.hidden||sharedWithMe||!(revealEligible()||(layer==="Surface"&&revealPair(selected)));revealToggle.textContent=layer==="Surface"?"Reveal inside":revealActive?"Anatomy only":"Surface reveal";zoomToggle.hidden=!selected||!p||img.hidden;zoomToggle.textContent=focus?"Zoom out":"Zoom in";detailToggle.textContent=selected?"← Full body":detail.hidden?"Choose region":"Close regions";detailToggle.setAttribute("aria-expanded",String(!detail.hidden));renderMarkers();}
 function setRegions(on){if(figure.classList.contains("hb-atlas-zoom"))return;regionsVisible=!!on&&!img.hidden&&!sharedWithMe;renderMarkers();}
 function renderMarkers(){markers.replaceChildren();if(effectOpen){regionToggle.hidden=true;return;}var available=!loading&&!img.hidden&&!sharedWithMe&&!figure.classList.contains("hb-atlas-zoom");regionToggle.hidden=!available;regionToggle.textContent=regionsVisible?"Hide landmarks":"Show landmarks";regionToggle.setAttribute("aria-expanded",String(regionsVisible));figure.classList.toggle("hb-figure-interactive",available||figure.classList.contains("hb-atlas-zoom"));if(!available)return;availablePoints().forEach(function(p){var marked=records.some(function(r){return hbContent(r).body_region===p[0]||hbRegionInsight(r,p[0]);});var dot=hbButton("",function(){showRegion(p[0]);},"hb-atlas-dot");dot.style.setProperty("--x",p[1]+"%");dot.style.setProperty("--y",p[2]+"%");if(!regionsVisible)dot.classList.add("hb-dot-discreet");dot.title=p[0];dot.setAttribute("aria-label",p[0]);if(marked){dot.classList.add("has-observation");dot.setAttribute("aria-label",p[0]+" — recorded finding");}markers.append(dot);});}
 var parentBack=shell._habitatBack;shell._habitatBack=function(){if(!current())return false;if(!detail.hidden){closeRegion();return true;}if(regionsVisible){setRegions(false);return true;}return parentBack?parentBack():false;};
 function closeRegion(){effectOpen=false;effectOverlay.hidden=true;var wasReveal=revealActive||organPlate()||loading;selected=null;healthNav.region=null;organIndex=0;healthNav.organIndex=0;zoomed=false;regionsVisible=false;detail.hidden=true;explorer.classList.remove("hb-region-open");if(wasReveal)refresh();else renderFocus();detailToggle.focus({preventScroll:true});}
 function showRegion(region,keepZoom,initial){effectOpen=false;effectOverlay.hidden=true;
  if(selected!==region){organIndex=0;healthNav.organIndex=0;}selected=region;healthNav.region=region;regionsVisible=false;revealWanted=true;zoomed=!!region&&(keepZoom===undefined?true:keepZoom);detail.hidden=false;explorer.classList.toggle("hb-region-open",!!region);renderDetail();if(!initial&&(revealActive||useReveal()||layer==="Organs"))refresh();else renderFocus();
 }
 function renderDetail(){
  if(effectOpen){renderEffect();return;}detail.replaceChildren();
  var label=hbEl("label","hb-atlas-region-label",selected?"Change region":"Choose a body region"),select=hbEl("select","hb-atlas-region");select.setAttribute("aria-label","Body region");var placeholder=hbEl("option",null,"Select region…");placeholder.value="";placeholder.disabled=true;select.append(placeholder);healthBodyRegions.forEach(function(k){var opt=hbEl("option",null,k);opt.value=k;select.append(opt);});select.value=selected||"";select.onchange=function(){showRegion(select.value);};label.append(select);
  if(!selected){detail.append(label);return;}
  var fullBody=hbButton("← Full body",function(){closeRegion();},"hb-full-body-return");
  fullBody.setAttribute("aria-label","Return to full body view");
  detail.append(fullBody);
  var content=lesson(selected),study=organStudy(),head=hbEl("div","hb-atlas-learn");
  head.append(hbEl("span","hb-atlas-kicker",study?selected+" · organ study":layer+" anatomy"),hbEl("h4","hb-atlas-title",study?study.name:selected));
  if(!study)head.append(hbEl("strong","hb-atlas-term",content[0]));
  head.append(hbEl("p","hb-atlas-explanation",study?study.description:content[1]));
  var source=hbEl("a","hb-atlas-source","Anatomy reference");source.href=study?study.source:layer==="Circulation"?"https://www.nhlbi.nih.gov/health/heart":layer==="Muscles"&&/thigh|hip|knee|leg|foot|pelvis/.test(selected.toLowerCase())?"https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs":"https://medlineplus.gov/anatomy.html";source.target="_blank";source.rel="noopener noreferrer";head.append(source);
  if(study){var list=organStudies[selected],chooser=hbEl("div","hb-organ-pager"),prev=hbButton("‹",function(){moveOrgan(-1);},"hb-region-toggle"),next=hbButton("›",function(){moveOrgan(1);},"hb-region-toggle");prev.disabled=organIndex===0;next.disabled=organIndex===list.length-1;prev.setAttribute("aria-label","Previous organ");next.setAttribute("aria-label","Next organ");chooser.append(prev,hbEl("small",null,(organIndex+1)+"/"+list.length),next);head.append(chooser);}
  detail.append(head);
  if(!sharedWithMe){var findings=records.filter(function(r){return !!hbRegionInsight(r,selected);});if(findings.length){var clinical=hbEl("section","hb-region-findings");clinical.append(hbEl("h5",null,"From your clinical records"));findings.forEach(function(r){var finding=hbRegionInsight(r,selected);clinical.append(hbEl("strong",null,finding.title),hbEl("p",null,finding.text),hbButton("Read original provider note",function(){if(live()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-consult-link"));});detail.append(clinical);}}
  function moveOrgan(delta){var next=organIndex+delta;if(next<0||next>=organStudies[selected].length)return;organIndex=next;healthNav.organIndex=next;zoomed=true;renderDetail();if(organPlate()&&!loading){if(revealActive)alignLens();renderFocus();}}
  var commands=hbEl("div","hb-atlas-command");if(!sharedWithMe)commands.append(hbButton("+ Add observation",async function(){if(!live())return;var region=selected,structure=study?study.name:null,id=await ensureSpace();if(id&&live())editHealthRecord(id,null,uid,"Medical History",region,structure);},"hb-atlas-add"));
  var history=hbEl("div","hb-atlas-history");history.hidden=true;
  var matches=records.filter(function(r){return hbContent(r).body_region===selected;});
  var broad=/shoulder|arm|hand/.test(selected.toLowerCase())?"Arms & hands":/hip|thigh|knee|lower leg|ankle|foot/.test(selected.toLowerCase())?"Legs & feet":/upper back|lower back/.test(selected.toLowerCase())?"Back":null;
  var related=broad&&broad!==selected?records.filter(function(r){return hbContent(r).body_region===broad;}):[],all=matches.map(function(r){return [r,false];}).concat(related.map(function(r){return [r,true];})),page=0;
  var historyButton=hbButton("History ("+all.length+")",function(){history.hidden=!history.hidden;head.hidden=!history.hidden;historyButton.textContent=history.hidden?"History ("+all.length+")":"Anatomy";historyButton.setAttribute("aria-expanded",String(!history.hidden));},"hb-atlas-add");historyButton.setAttribute("aria-expanded","false");commands.append(historyButton);detail.append(commands,history);
  function drawHistory(){history.replaceChildren();if(!all.length){history.append(hbEl("p","hb-atlas-empty","No observations for this region yet."));return;}all.slice(page,page+1).forEach(function(item){var r=item[0],entry=hbEl("div","hb-atlas-event");entry.append(hbEl("small",null,(item[1]?"Related · ":"")+(hbContent(r).anatomy_structure?hbContent(r).anatomy_structure+" · ":"")+(r.created_at?new Date(r.created_at).toLocaleDateString():"")),hbButton(r.title,function(){if(live()&&chosen)readHealthRecord(chosen.id,r,uid,sharedWithMe);},"hb-record-title"));history.append(entry);});if(all.length>1){var controls=hbEl("div","hb-atlas-command"),prev=hbButton("‹",function(){page--;drawHistory();},"hb-region-toggle"),next=hbButton("›",function(){page++;drawHistory();},"hb-region-toggle");prev.setAttribute("aria-label","Previous observation");next.setAttribute("aria-label","Next observation");prev.disabled=page===0;next.disabled=page+1>=all.length;controls.append(prev,hbEl("small",null,(page+1)+"/"+all.length),next);history.append(controls);}}
  drawHistory();
 }
 async function offerCirculationUpload(n){
  if(!live()||n!==request||sharedWithMe)return;
  note.replaceChildren(hbEl("span",null,"Private front illustration not yet available. "));
  var picker=hbEl("input");picker.type="file";picker.accept="image/webp,.webp";picker.hidden=true;note.append(picker);
  var add=hbButton("Add circulation illustration",function(){if(!circulationUploadBusy)picker.click();},"hb-consult-link");note.append(add);
  picker.onchange=async function(){var file=picker.files&&picker.files[0];if(!file||circulationUploadBusy||!live()||n!==request)return;if(file.type!=="image/webp"||file.size>6291456){note.prepend(hbEl("span",null,"Choose a WebP image under 6 MB. "));return;}circulationUploadBusy=true;add.disabled=true;add.textContent="Saving privately…";try{if(!circulationRecord){var space=await ensureSpace();if(!space||!live()||n!==request)return;var created=await db.from("private_space_records").insert({space_id:space,title:"Circulation · front illustration",content:{category:"Anatomy Assets",asset_key:"circulation-front",notes:"Illustrative anatomy, not a diagnostic image."}}).select("id,title,content").single();if(created.error||!created.data)throw Error("record");circulationRecord=created.data;records.push(circulationRecord);}if(!live()||n!==request)return;var saved=await db.storage.from("habitat-private").upload(circulationRecord.id+"/Front Circulatory.webp",file,{upsert:false,contentType:"image/webp"});if(saved.error)throw Error("upload");if(live()&&n===request){delete cache["Front Circulatory.webp"];refresh();}}catch(e){if(live()&&n===request){add.disabled=false;add.textContent="Try upload again";note.prepend(hbEl("span",null,"Could not save illustration. "));}}finally{circulationUploadBusy=false;picker.value="";}};
 }
 async function refresh(){
  var n=++request;regionsVisible=false;loading=true;healthNav.layer=layer;healthNav.view=view;layers.replaceChildren();angles.replaceChildren();
  Object.keys(assets).forEach(function(k){var b=hbButton(k,function(){if(k===layer)return;layer=k;revealWanted=true;if(!assets[k][view])view="Front";refresh();},"hb-layer");b.setAttribute("aria-pressed",String(k===layer));layers.append(b);});
  Object.keys(assets[layer]).forEach(function(k){var b=hbButton(k,function(){if(view===k)return;view=k;revealWanted=true;refresh();},"hb-angle");b.setAttribute("aria-pressed",String(k===view));angles.append(b);});
  img.hidden=true;lens.hidden=true;revealActive=false;art.classList.remove("has-reveal");renderFocus();if(!detail.hidden)renderDetail();note.textContent="Loading illustration…";
  if(sharedWithMe){loading=false;note.textContent="Illustrations are available only in your own space.";return;}
  async function blobFor(key){
   if(cache[key])return cache[key];
   var path=key==="Front Circulatory.webp"&&circulationRecord?circulationRecord.id+"/"+key:"Anatomy Assets/"+key;
   if(key==="Front Circulatory.webp"&&!circulationRecord)return null;
   var res=await db.storage.from("habitat-private").download(path);
   if(!live()||n!==request)return null;
   if(res.error||!res.data)return null;cache[key]=res.data;return res.data;
  }
  function loadImage(blob,cls,alt){
   return new Promise(function(resolve){var url=URL.createObjectURL(blob),node=new Image();node.className=cls;node.alt=alt;node.onload=function(){URL.revokeObjectURL(url);resolve(live()&&n===request?node:null);};node.onerror=function(){URL.revokeObjectURL(url);resolve(null);};node.src=url;});
  }
  var key=organPlate()?"Front organs.webp":assets[layer][view],want=useReveal(),base=want?assets.Surface[view]:key,blobs=await Promise.all([blobFor(base),want?blobFor(key):Promise.resolve(null)]);
  if(!live()||n!==request)return;
  if(!blobs[0]||(want&&!blobs[1])){loading=false;if(layer==="Circulation"){offerCirculationUpload(n);return;}note.textContent="Private illustration unavailable for this account.";return;}
  var loaded=await Promise.all([loadImage(blobs[0],"hb-atlas-image","Private illustrative anatomy"),want?loadImage(blobs[1],"hb-atlas-inside",""):Promise.resolve(null)]);
  if(!live()||n!==request)return;
  if(!loaded[0]||(want&&!loaded[1])){loading=false;note.textContent="Unable to display illustration.";return;}
  img=loaded[0];if(want){inside=loaded[1];lens.replaceChildren(inside);}art.replaceChildren(img,lens);
  loading=false;figure.style.aspectRatio=img.naturalWidth+"/"+img.naturalHeight;figure.style.setProperty("--atlas-ratio",String(img.naturalWidth/img.naturalHeight));img.hidden=false;revealActive=want;art.classList.toggle("has-reveal",want);
  if(want){alignLens();lens.hidden=false;note.textContent="Surface + "+layer.toLowerCase()+" · illustrative alignment";}
  else note.textContent=layer==="Circulation"?"Illustrative circulation · not a diagnostic image":organPlate()?"Chest, digestive & pelvic plate · illustrative":view==="Side"&&layer!=="Surface"?"Combined side anatomy · illustrative reference":"Illustrative "+layer.toLowerCase()+" · approximate regions";
  renderFocus();
 }
 if(selected)showRegion(selected,true,true);refresh();
}
function hbDate(v){if(!v)return "";var d=new Date(v);return Number.isNaN(+d)?v:d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short",hour12:true});}
function hbOptions(values){return values.map(function(v){return '<option value="'+esc(v)+'">'+esc(v)+'</option>';}).join("");}
async function hbCategoryRecords(space,category,record){
 try{
  var rr=await db.from("private_space_records").select("id,title,content,created_at,updated_at").eq("space_id",space).eq("content->>category",category).order("created_at",{ascending:false});
  if(!rr.error&&Array.isArray(rr.data))return rr.data;
 }catch(_){}
 return record?[record]:[];
}
function editHealthRecord(space,record,uid,category,region,structure){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=record?hbContent(record):{},cat=record?hbCategory(record):category||"Medical History",team=cat==="Healthcare Team",visit=cat==="Appointments";
 if(cat==="Family History"&&typeof editFamilyMember==="function"){
  hbCategoryRecords(space,cat,record).then(function(contextRecords){
   if(user&&user.id===uid&&activeTab()===tab)editFamilyMember(space,record,uid,tab,contextRecords,function(){if(user&&user.id===uid&&activeTab()===tab)renderHealthBinder();});
  });return;
 }
 if(cat==="Care Philosophy"&&(typeof editCarePhilosophy==="function"||typeof openCarePhilosophy==="function")){
  hbCategoryRecords(space,cat,record).then(function(contextRecords){
   if(!user||user.id!==uid||activeTab()!==tab)return;
   var refresh=function(){if(user&&user.id===uid&&activeTab()===tab)renderHealthBinder();};
   if(!record&&contextRecords.length&&typeof openCarePhilosophy==="function")openCarePhilosophy(space,contextRecords,uid,false,tab,refresh);
   else if(typeof editCarePhilosophy==="function")editCarePhilosophy(space,record,uid,tab,refresh);
   else if(typeof openCarePhilosophy==="function")openCarePhilosophy(space,contextRecords,uid,false,tab,refresh);
  });return;
 }
 var fields='<label>Title<input name="title" maxlength="200" required autocomplete="off"></label>';
 if(team)fields+='<label>Care division<select name="group">'+hbOptions(healthGroups.concat(["Other"]))+'</select></label>';
 if(team||visit)fields+='<label>Provider / practice<input name="provider" maxlength="200" autocomplete="off"></label><label>Status<select name="status">'+hbOptions(team?Array.from(new Set(["Not selected","Researching","In-network verified","Confirmed provider","Inactive","Referral issued","Authorization pending","Scheduling pending","Discussed","Scheduled","Completed",c.status].filter(Boolean))):["To schedule","Scheduled","Confirmed","Completed","Cancelled"])+'</select></label><label>Phone<input name="phone" type="tel" maxlength="80" autocomplete="off"></label><label>Address<input name="address" maxlength="300" autocomplete="off"></label>'+((team||visit)?'<label>Website<input name="website" type="url" maxlength="500" autocomplete="off"></label>':'')+'<label>Insurance verification / source<input name="insurance" maxlength="400" autocomplete="off"></label>';
 if(team||visit)fields+='<label>Provider portrait URL (optional, HTTPS)<input name="photo_url" type="url" maxlength="1000"></label>';
 if(team)fields+='<fieldset><legend>Referral coordination</legend><label>My scheduling order (not medical urgency)<input name="referral_order" type="number" min="1" max="999" step="1"></label><label>Clinician-confirmed urgency<input name="referral_urgency" maxlength="200"></label><label>Dependencies / prerequisites<textarea name="referral_dependencies" rows="3"></textarea></label><label>Authorization / readiness<input name="referral_readiness" maxlength="300"></label></fieldset>';
 if(visit)fields+='<label>Appointment date &amp; time<input name="date" type="datetime-local"></label>';
 if(cat==="Call Desk")fields+='<label>Phone<input name="phone" type="tel"></label><label>Status<select name="status">'+hbOptions(["To call","Awaiting reply","Follow-up needed","Completed"])+'</select></label><label>What to say<textarea name="call_script" rows="6"></textarea></label><label>Questions to ask<textarea name="call_questions" rows="5"></textarea></label><label>Follow-up date<input name="call_followup" type="date"></label>';
 if(!team&&!visit&&cat!=="Call Desk")fields+='<label>Body region (optional)<select name="body_region"><option value="">Not associated</option>'+hbOptions(healthBodyRegions)+'</select></label>';
 if(!team&&!visit&&(structure||c.anatomy_structure))fields+='<label>Anatomical structure (optional)<input name="anatomy_structure" maxlength="100"></label>';
 if(cat==="Medical History")fields+='<fieldset><legend>Clinical record details</legend><label>Record type<select name="record_kind"><option value="">Unclassified</option>'+hbOptions(["Laboratory","Diagnostics","Immunizations","Clinical history"])+'</select></label><label>Clinical date<input name="date" type="date"></label><label>Source / laboratory<input name="clinical_source" maxlength="300"></label><label>Biomarker (optional)<input name="biomarker" maxlength="150"></label><label>Numeric result<input name="result_value" type="number" step="any"></label><label>Unit<input name="result_unit" maxlength="50"></label><label>Reported reference interval<input name="reference_interval" maxlength="150"></label></fieldset>';
 fields+='<label>Notes<textarea name="notes" rows="7" autocomplete="off"></textarea></label><button type="submit" class="btn">Save '+(visit?"appointment":"record")+'</button>';
 var f=openForm(record?"Edit "+record.title:"Add "+cat,fields,true);
 var values=Object.assign({title:record?record.title:structure?"Observation · "+structure:"",body_region:region||"",anatomy_structure:structure||""},c);
 Object.keys(values).forEach(function(k){if(f.elements[k]&&typeof values[k]==="string")f.elements[k].value=values[k];});
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
 if(record)mountResidenceAttachments(f,record.id,uid,tab);
 else f.querySelector("[data-editor-save]").before(hbEl("p","hint","Save this record first to attach files."));
 f.addEventListener("submit",async function(e){e.preventDefault();if(f._saving||!user||user.id!==uid||activeTab()!==tab)return;var title=formVal(f,"title");if(!title)return;
  var content=Object.assign({},c,{category:cat,notes:formVal(f,"notes")});
  ["call_script","call_questions","call_followup","group","provider","status","phone","address","website","photo_url","insurance","date","body_region","anatomy_structure","referral_order","referral_urgency","referral_dependencies","referral_readiness","record_kind","clinical_source","biomarker","result_value","result_unit","reference_interval"].forEach(function(k){if(f.elements[k])content[k]=formVal(f,k);});
  if(f.elements.photo_url&&content.photo_url&&!/^https:\/\//i.test(content.photo_url)){showError("Use an HTTPS portrait URL.");return;}
  if(f.elements.website&&content.website&&!/^https?:\/\//i.test(content.website)){showError("Use an http or https website address.");return;}
  f._saving=true;try{var payload={title:title,content:content,updated_at:new Date().toISOString()},r=record?await db.from("private_space_records").update(payload).eq("id",record.id).eq("space_id",space).eq("updated_at",record.updated_at).select("id").single():await db.from("private_space_records").insert(Object.assign({space_id:space},payload)).select("id").single();
   if(!user||user.id!==uid||activeTab()!==tab||!f.isConnected||el("formOverlay").hidden)return;
   if(r.error){showError("Could not save health record. If it changed elsewhere, reopen the record and try again.");return;}closeOv("formOverlay");renderHealthBinder();
  }finally{f._saving=false;}
 });
}

function hbBriefTopics(notes){
 var known=["Goals","Priority concerns","Cardiovascular & respiratory","Musculoskeletal","Hormonal & reproductive","Nutrition & metabolism","Dermatology & allergies","Sleep & recovery","Preventive medicine","Care coordination","Administrative","Sources"],groups=[],current=null;
 String(notes||"").split(/\r?\n/).forEach(function(line){
  var t=line.trim(),m=/^([^:]{1,45}):\s*(.*)$/.exec(t),label=m&&known.find(function(k){return k.toLowerCase()===m[1].trim().toLowerCase();});
  if(!current&&!groups.length&&/^CONSULTATION BRIEF/i.test(t))return;
  if(label){current={title:label,lines:[m[2]]};groups.push(current);return;}
  if(!current){if(!t)return;current={title:"Visit notes",lines:[]};groups.push(current);}
  current.lines.push(line);
 });
 return groups.map(function(g){return {title:g.title,text:g.lines.join("\n").trim()};});
}
function hbAppointmentIdentity(record,c){
 var identity=hbEl("section","hb-provider-id"),portrait=hbEl("div","hb-provider-portrait"),copy=hbEl("div","hb-provider-identity");
 var initials=String(c.provider||record.title).trim().split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w[0];}).join("").toUpperCase();
 portrait.append(hbEl("span",null,initials));portrait.setAttribute("aria-label","No provider portrait saved");
 if(c.photo_url&&/^https:\/\//i.test(c.photo_url)){var photo=hbEl("img");photo.alt=c.provider||record.title;photo.referrerPolicy="no-referrer";photo.onload=function(){portrait.replaceChildren(photo);portrait.removeAttribute("aria-label");};photo.src=c.photo_url;}
 copy.append(hbEl("small",null,record.title),hbEl("h3",null,c.provider||"Provider not selected"));if(c.provider_specialty)copy.append(hbEl("p","hb-provider-specialty",c.provider_specialty));if(c.date)copy.append(hbEl("p",null,hbDate(c.date)));if(c.status)copy.append(hbEl("small","hb-provider-status",c.status));if(c.address)copy.append(hbEl("p",null,c.address));
 if(c.website&&/^https:\/\//i.test(c.website)){var link=hbEl("a","hb-consult-link","Provider profile ↗");link.href=c.website;link.target="_blank";link.rel="noopener noreferrer";copy.append(link);}
 identity.append(portrait,copy);return identity;
}
function hbConsultation(space,record,uid,readonly){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record),f=openForm("Consultation brief",'<section class="hb-consult" data-consult-room></section>',true),root=f.querySelector("[data-consult-room]"),groups=hbBriefTopics(c.notes),selected=0;
 function current(){return user&&user.id===uid&&activeTab()===tab&&f.isConnected&&!el("formOverlay").hidden;}
 function reopen(){if(user&&user.id===uid&&activeTab()===tab)hbConsultation(space,record,uid,readonly);}
 function confirmLeave(){return !f._draftDirty||confirm("Discard unsaved Before / After changes?");}
 var tools=hbEl("nav","hb-consult-tools"),back=hbButton("‹ Appointment",function(){if(current()&&confirmLeave())readHealthRecord(space,record,uid,readonly);},"hb-consult-link");
 tools.setAttribute("aria-label","Consultation actions");tools.append(back);
 tools.append(hbButton("Care philosophy",function(){
  if(!current()||!confirmLeave())return;
  if(typeof openCarePhilosophyFromConsultation==="function")openCarePhilosophyFromConsultation(space,uid,readonly,tab,reopen);
  else showError("Care Philosophy is unavailable right now.");
 },"hb-consult-link"));
 tools.append(hbButton("Family history",function(){
  if(!current()||!confirmLeave())return;
  if(typeof openFamilyHistoryFromConsultation==="function")openFamilyHistoryFromConsultation(space,uid,readonly,tab,reopen);
  else showError("Family History is unavailable right now.");
 },"hb-consult-link"));
 if(!readonly)tools.append(hbButton("Edit notes",function(){if(current()&&confirmLeave())editHealthRecord(space,record,uid,"Appointments");},"hb-consult-link"));
 root.append(tools);
 var head=hbEl("header","hb-consult-head");head.append(hbAppointmentIdentity(record,c));root.append(head);
 function plainObject(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
 function groupLines(title){
  var group=groups.find(function(g){return g.title===title;});
  return group?group.text.split(/\n/).filter(Boolean).map(function(t){return t.replace(/^\s*(?:•|[-*])\s*/,"").trim();}):[];
 }
 var beforeFields=[
  ["transportation","Transportation"],
  ["payment","Payment"],
  ["insurance","Insurance"],
  ["provider_relations","Provider Relations"],
  ["administrative_preparation","Administrative preparation"]
 ],afterFields=[
  ["orders_referrals","Orders and referrals"],
  ["follow_up_instructions","Follow-up instructions"],
  ["after_visit_summary","After-visit summary"],
  ["outstanding_administrative_matters","Outstanding administrative matters"]
 ];
 function seededBefore(){
  var stored=plainObject(c.before_visit),buckets={transportation:[],payment:[],insurance:[],provider_relations:[],administrative_preparation:[]};
  groupLines("Administrative").forEach(function(line){
   var text=line.toLowerCase(),key="administrative_preparation";
   if(/provider relations|primary care designation|pcp designation|designation|referral|authorization|in-network|out-of-network/.test(text))key="provider_relations";
   else if(/insurance|coverage|benefit|eligibility|member id|policy/.test(text))key="insurance";
   else if(/payment|pay\b|cost|balance|billing|bill\b|copay|co-pay|deductible/.test(text))key="payment";
   else if(/transport|ride|drive|driving|parking|travel|arrival|arrive/.test(text))key="transportation";
   buckets[key].push(line);
  });
  var values={};
  beforeFields.forEach(function(field){
   values[field[0]]=Object.prototype.hasOwnProperty.call(stored,field[0])&&typeof stored[field[0]]==="string"?stored[field[0]]:buckets[field[0]].join("\n");
  });
  return values;
 }
 function storedAfter(){
  var stored=plainObject(c.after_visit),values={};
  afterFields.forEach(function(field){values[field[0]]=typeof stored[field[0]]==="string"?stored[field[0]]:"";});
  return values;
 }
 var drafts={before_visit:seededBefore(),after_visit:storedAfter()};
 function canonical(value){
  if(!value||typeof value!=="object")return JSON.stringify(value);
  if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
  return "{"+Object.keys(value).sort().map(function(key){return JSON.stringify(key)+":"+canonical(value[key]);}).join(",")+"}";
 }
 var baselines={
  before_visit:canonical(plainObject(c.before_visit)),
  after_visit:canonical(plainObject(c.after_visit))
 };
 var phase="During",layer="Concerns",done=Object.assign({},plainObject(c.discussion_progress)),phaseNav=hbEl("nav","hb-care-filter"),panel=hbEl("section"),icons=["♡","♧","◐","✳","◎","☾","◇","✚"],clinical=groups.filter(function(g){return !["Administrative","Sources","Priority concerns","Visit notes","Goals"].includes(g.title);});
 root.append(phaseNav,panel);
 async function saveStructured(kind,fields,status,button){
  if(!current()||readonly||button.disabled)return;
  var cleaned={};fields.forEach(function(field){cleaned[field[0]]=String(drafts[kind][field[0]]||"").trim();});
  button.disabled=true;status.textContent="Saving…";
  try{
   var latest=await db.from("private_space_records").select("content,updated_at").eq("id",record.id).eq("space_id",space).single();
   if(!current())return;
   if(latest.error||!latest.data)throw Error("Could not load the current appointment.");
   var latestContent=plainObject(latest.data.content);
   if(canonical(plainObject(latestContent[kind]))!==baselines[kind])throw Error("This section changed elsewhere. Reopen the appointment and try again.");
   var payload=Object.assign({},latestContent);payload[kind]=cleaned;
   var saved=await db.from("private_space_records").update({content:payload,updated_at:new Date().toISOString()}).eq("id",record.id).eq("space_id",space).eq("updated_at",latest.data.updated_at).select("id,updated_at").maybeSingle();
   if(!current())return;
   if(saved.error||!saved.data)throw Error("Appointment changed or could not be saved. Reopen and try again.");
   record.content=payload;c=payload;record.updated_at=saved.data.updated_at;
   drafts[kind]=Object.assign({},cleaned);baselines[kind]=canonical(cleaned);
   status.textContent="Saved.";
   f._draftDirty=false;f._draftBaseline=formFingerprint(f);
  }catch(e){
   if(current())status.textContent=e.message||"Could not save this section.";
  }finally{
   if(current())button.disabled=false;
  }
 }
 function drawStructured(kind,fields,heading){
  panel.append(hbEl("h4",null,heading));
  fields.forEach(function(field){
   var label=hbEl("label","hb-review-label",field[1]),input=hbEl("textarea");
   input.name=kind+"_"+field[0];input.rows=3;input.maxLength=6000;input.value=drafts[kind][field[0]]||"";
   input.readOnly=!!readonly;input.disabled=!!readonly;input.style.cssText="width:100%;box-sizing:border-box";
   input.oninput=function(){drafts[kind][field[0]]=input.value;f._draftDirty=true;};
   label.append(input);panel.append(label);
  });
  if(!readonly){
   var status=hbEl("p","hb-status");status.setAttribute("role","status");
   var save=hbButton(kind==="before_visit"?"Save Before details":"Save After details",function(){saveStructured(kind,fields,status,save);},"hb-record-add");
   panel.append(save,status);
  }
 }
 function snapshot(){
  var data=plainObject(c.priority_snapshot),section=hbEl("section","hb-snapshot");
  section.append(hbEl("h4","hb-snapshot-title","Priority clinical snapshot"));
  var metrics=Array.isArray(data.metrics)?data.metrics:[],groups=Array.isArray(data.sections)?data.sections:[];
  if(metrics.length){
   var band=hbEl("div","hb-snapshot-metrics");
   metrics.forEach(function(m){if(!m||!m.label||!m.value)return;var cell=hbEl("div","hb-snapshot-metric");cell.append(hbEl("small",null,m.label),hbEl("strong",null,m.value));if(m.detail)cell.append(hbEl("span",null,m.detail));band.append(cell);});
   section.append(band);
  }
  if(groups.length){
   var grid=hbEl("div","hb-snapshot-groups");
   groups.forEach(function(g){if(!g||!Array.isArray(g.items)||!g.items.length)return;var col=hbEl("section","hb-snapshot-group"),list=hbEl("ul","hb-clinical-bullets");col.append(hbEl("h5",null,g.label));g.items.forEach(function(t){list.append(hbEl("li",null,t));});col.append(list);grid.append(col);});
   section.append(grid);
  }else{
   var list=hbEl("ul","hb-clinical-bullets");groupLines("Priority concerns").forEach(function(t){list.append(hbEl("li",null,t.replace(/^Ask:\s*/,"")));});section.append(list);
  }
  if(data.as_of)section.append(hbEl("small","hb-snapshot-date",data.as_of));
  return section;
 }
 function draw(){
  if(!current())return;
  panel.replaceChildren();phaseNav.replaceChildren();
  ["Before","During","After"].forEach(function(p){
   var b=hbButton(p,function(){phase=p;draw();},"hb-care-filter-link");
   b.setAttribute("aria-pressed",String(phase===p));phaseNav.append(b);
  });
  function entries(items){
   var list=hbEl("ul","hb-clinical-bullets hb-discussion-bullets");
   items.filter(Boolean).forEach(function(t){list.append(hbEl("li",null,t));});
   if(list.childElementCount)panel.append(list);
   else panel.append(hbEl("p","hb-empty","No notes in this section yet."));
  }
  if(phase==="Before"){
   drawStructured("before_visit",beforeFields,"Before the visit");
   var adminLines=groupLines("Administrative");
   if(adminLines.length){
    var adminDetails=hbEl("details");
    adminDetails.append(hbEl("summary",null,"Administrative notes"));
    adminLines.forEach(function(line){adminDetails.append(hbEl("p",null,line));});
    panel.append(adminDetails);
   }
   return;
  }
  if(phase==="After"){
   drawStructured("after_visit",afterFields,"After the visit");
   var resources=Array.isArray(c.after_visit_resources)?c.after_visit_resources:[];
   var resourceSection=hbEl("section","hb-visit-resources");
   resources.forEach(function(resource){
    if(!resource||resource.kind!=="youtube"||!(/^[A-Za-z0-9_-]{11}$/).test(resource.video_id||""))return;
    var link=hbEl("a","hb-visit-media");
    link.href="https://www.youtube.com/watch?v="+resource.video_id;
    link.target="_blank";link.rel="noopener noreferrer";
    link.setAttribute("aria-label","Play "+(resource.title||"recommended video")+" on YouTube (opens new tab)");
    var thumb=hbEl("span","hb-visit-thumb"),img=hbEl("img");
    img.src="https://i.ytimg.com/vi/"+resource.video_id+"/hqdefault.jpg";
    img.alt="";img.loading="lazy";img.referrerPolicy="no-referrer";
    img.onerror=function(){img.remove();};
    var play=hbEl("span","hb-visit-play","▶");play.setAttribute("aria-hidden","true");
    thumb.append(img,play);
    var details=hbEl("span","hb-visit-media-details");
    details.append(hbEl("strong",null,resource.title||"Recommended video"));
    if(resource.creator)details.append(hbEl("span","hb-visit-media-creator",resource.creator));
    if(resource.subtitle)details.append(hbEl("span","hb-visit-media-subtitle",resource.subtitle));
    details.append(hbEl("span","hb-visit-media-action","Play on YouTube ↗"));
    link.append(thumb,details);resourceSection.append(link);
   });
   if(resourceSection.childElementCount){
    resourceSection.prepend(hbEl("h5",null,"Recommended listening"));
    resourceSection.append(hbEl("p","hb-visit-media-note","Selected from your provider’s recommended creator."));
    panel.insertBefore(resourceSection,panel.children[1]||null);
   }
   var coordination=groupLines("Care coordination");
   if(coordination.length){panel.append(hbEl("h4",null,"Care coordination"));entries(coordination);}
   panel.append(hbButton("Private physician evaluation",function(){if(current()&&confirmLeave())hbVisitReview(space,record,uid,readonly);},"hb-record-add"));
   return;
  }
  var priority=groups.find(function(g){return g.title==="Priority concerns";});
  if(priority||c.priority_snapshot)panel.append(snapshot());
  panel.append(hbEl("h4",null,"Clinical discussion · "+Object.keys(done).filter(function(k){return done[k];}).length+"/"+clinical.length));
  if(!clinical.length){
   panel.append(hbEl("p","hb-empty",groups.length?"No clinical discussion categories yet.":"No consultation notes yet."));
   return;
  }
  if(selected<0||selected>=clinical.length)selected=0;
  var grid=hbEl("div");grid.style.cssText="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0";
  clinical.forEach(function(g,i){
   var b=hbButton("",function(){selected=i;draw();},"hb-consult-topic");
   b.style.cssText="display:flex;flex-direction:column;align-items:center;text-align:center;white-space:normal;padding:10px 3px;min-width:0;font-size:11px";
   b.append(hbEl("span",null,done[clinical[i].title]?"✓":icons[i]||"◇"),hbEl("span",null,g.title));
   b.firstChild.style.cssText="font-size:25px;color:#b39a6b";
   b.setAttribute("aria-current",String(selected===i));grid.append(b);
  });
  panel.append(grid);
  var g=clinical[selected];panel.append(hbEl("h4",null,g.title));
  var tabs=hbEl("nav","hb-care-filter");
  ["Concerns","Questions","Goals"].forEach(function(t){
   var b=hbButton(t,function(){layer=t;draw();},"hb-care-filter-link");
   b.setAttribute("aria-pressed",String(layer===t));tabs.append(b);
  });
  panel.append(tabs);
  var ls=groupLines(g.title);
  var goals=ls.filter(function(t){return /^Goal:/i.test(t);}).map(function(t){return t.replace(/^Goal:\s*/i,"");});
  entries(layer==="Questions"?ls.filter(function(t){return /^Ask:/i.test(t);}).map(function(t){return t.replace(/^Ask:\s*/i,"");}):layer==="Goals"?(goals.length?goals:groupLines("Goals")):ls.filter(function(t){return !/^(Ask|Goal):/i.test(t);}));

  var label=hbEl("label"),check=hbEl("input");
  check.type="checkbox";check.checked=!!done[clinical[selected].title];check.disabled=!!readonly;
  check.onchange=async function(){
   var key=clinical[selected].title,value=check.checked;check.disabled=true;
   try{
    var latest=await db.from("private_space_records").select("content,updated_at").eq("id",record.id).eq("space_id",space).single();
    if(latest.error||!latest.data)throw Error("Could not load the current appointment.");
    var payload=Object.assign({},plainObject(latest.data.content));
    payload.discussion_progress=Object.assign({},plainObject(payload.discussion_progress),{[key]:value});
    var saved=await db.from("private_space_records").update({content:payload,updated_at:new Date().toISOString()}).eq("id",record.id).eq("space_id",space).eq("updated_at",latest.data.updated_at).select("id,updated_at").maybeSingle();
    if(saved.error||!saved.data)throw Error("Could not save progress");
    done=payload.discussion_progress;record.content=payload;c=payload;record.updated_at=saved.data.updated_at;
   }catch(e){showError("Progress not saved. Please try again.");}
   if(current())draw();
  };
  label.append(check,document.createTextNode(" Discussed with provider"));panel.append(label);
 }
 draw();
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}
function hbVisitReview(space,record,uid,readonly){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record),old=c.visit_review&&typeof c.visit_review==="object"?c.visit_review:{},criteria=[["listening","Felt heard and respected"],["thoroughness","Concerns explored thoroughly"],["prevention","Preventative care discussed"],["coordination","Care / referral coordination"],["autonomy","Supported my medical autonomy"]];
 var f=openForm("Visit review",'<section class="hb-visit-review"></section>',true),root=f.querySelector(".hb-visit-review");
 function current(){return user&&user.id===uid&&activeTab()===tab&&f.isConnected&&!el("formOverlay").hidden;}
 root.append(hbButton("‹ Appointment",function(){if(current()&&!f._draftDirty)readHealthRecord(space,record,uid,readonly);else if(current()&&confirm("Discard unsaved review changes?"))readHealthRecord(space,record,uid,readonly);},"hb-consult-link"),hbEl("h3","hb-consult-title",record.title),hbEl("p","hb-detail",c.provider||""));
 var choices=[["","Not evaluated"],["yes","Yes"],["mixed","Mixed"],["no","No"]],inputs={};
 criteria.forEach(function(k){var row=hbEl("fieldset","hb-review-criterion"),legend=hbEl("legend",null,k[1]);row.append(legend);var options=hbEl("div","hb-review-options");choices.forEach(function(choice){var label=hbEl("label","hb-review-choice"),radio=hbEl("input");radio.type="radio";radio.name="review_"+k[0];radio.value=choice[0];radio.checked=(old[k[0]]||"")===choice[0];radio.disabled=!!readonly;label.append(radio,hbEl("span",null,choice[1]));options.append(label);});row.append(options);root.append(row);});
 var label=hbEl("label","hb-review-label","My next step"),decision=hbEl("select");decision.name="review_decision";[["","Not decided"],["continue","Continue evaluating"],["establish","Interested in establishing care"],["search","Continue searching"]].forEach(function(x){var o=hbEl("option",null,x[1]);o.value=x[0];decision.append(o);});decision.value=old.decision||"";decision.disabled=!!readonly;label.append(decision);root.append(label);
 var noteLabel=hbEl("label","hb-review-label","Follow-up / notes"),notes=hbEl("textarea");notes.name="review_notes";notes.rows=4;notes.maxLength=6000;notes.value=old.notes||"";notes.readOnly=!!readonly;noteLabel.append(notes);root.append(noteLabel);
 if(!readonly){var status=hbEl("p","hb-status");status.setAttribute("role","status");var save=hbButton("Save review",async function(){
  if(!current()||f._saving)return;f._saving=true;save.disabled=true;status.textContent="Saving…";
  try{
   var latest=await db.from("private_space_records").select("content,updated_at").eq("id",record.id).eq("space_id",space).single();if(!current())return;
   if(latest.error||!latest.data)throw Error("Could not load the current appointment.");
   var currentContent=latest.data.content||{},serverReview=currentContent.visit_review||{};
   if(JSON.stringify(serverReview)!==JSON.stringify(old))throw Error("This review changed elsewhere. Reopen the appointment and try again.");
   var result={decision:decision.value,notes:notes.value.trim(),reviewed_at:new Date().toISOString()};criteria.forEach(function(k){var radio=f.querySelector('input[name="review_'+k[0]+'"]:checked');result[k[0]]=radio?radio.value:"";});
   var payload=Object.assign({},currentContent,{visit_review:result}),saved=await db.from("private_space_records").update({content:payload,updated_at:new Date().toISOString()}).eq("id",record.id).eq("space_id",space).eq("updated_at",latest.data.updated_at).select("id").maybeSingle();
   if(!current())return;if(saved.error||!saved.data)throw Error("Appointment changed or could not be saved. Reopen and try again.");
   f._draftDirty=false;f._draftBaseline=formFingerprint(f);closeOv("formOverlay");renderHealthBinder();
  }catch(e){if(current())status.textContent=e.message||"Could not save visit review.";}finally{f._saving=false;save.disabled=false;}
 },"hb-record-add");root.append(save,status);}
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}
function readHealthRecord(space,record,uid,readonly){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record),cat=hbCategory(record);
 if(cat==="Family History"&&typeof openFamilyProfile==="function"){
  hbCategoryRecords(space,cat,record).then(function(contextRecords){
   if(user&&user.id===uid&&activeTab()===tab)openFamilyProfile(space,record,uid,readonly,tab,contextRecords,function(){if(user&&user.id===uid&&activeTab()===tab)renderHealthBinder();});
  });return;
 }
 if(cat==="Care Philosophy"&&typeof openCarePhilosophy==="function"){
  hbCategoryRecords(space,cat,record).then(function(contextRecords){
   if(user&&user.id===uid&&activeTab()===tab)openCarePhilosophy(space,contextRecords.length?contextRecords:[record],uid,readonly,tab,function(){if(user&&user.id===uid&&activeTab()===tab)renderHealthBinder();});
  });return;
 }
 var f=openForm(record.title,'<article data-hb-reader class="residence-reader"></article><button type="button" data-hb-edit class="btn ghost">Edit record</button><button type="button" class="btn ghost" data-close-form>Close</button>',true),a=f.querySelector("[data-hb-reader]");
 if(cat==="Healthcare Team"){
  a.classList.add("hb-provider-profile");
  var identity=hbEl("section","hb-provider-id"),portrait=hbEl("div","hb-provider-portrait"),copy=hbEl("div","hb-provider-identity");
  var initials=String(c.provider||record.title).trim().split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w[0];}).join("").toUpperCase();
  portrait.append(hbEl("span",null,initials));portrait.setAttribute("aria-label","No provider portrait saved");
  if(c.photo_url&&/^https:\/\//i.test(c.photo_url)){var photo=hbEl("img");photo.alt=c.provider||record.title;photo.referrerPolicy="no-referrer";photo.onload=function(){portrait.replaceChildren(photo);portrait.removeAttribute("aria-label");};photo.src=c.photo_url;}
  copy.append(hbEl("small",null,c.group||"Care team"),hbEl("h3",null,c.provider||"Provider not selected"),hbEl("p",null,record.title));if(c.status)copy.append(hbEl("small","hb-provider-status",c.status));identity.append(portrait,copy);a.append(identity);
  function facts(title,fields){var section=hbEl("section","hb-provider-facts"),dl=hbEl("dl");fields.forEach(function(pair){var v=c[pair[1]];if(v==null||v==="")return;var row=hbEl("div");row.append(hbEl("dt",null,pair[0]),hbEl("dd",null,String(v)));dl.append(row);});if(dl.children.length){section.append(hbEl("h4",null,title),dl);a.append(section);}}
  facts("Practice & coverage",[["Phone","phone"],["Address","address"],["Insurance","insurance"]]);
  var links=hbEl("div","hb-provider-links");if(c.phone){var number=String(c.phone).match(/^[+\d().\s-]+/);if(number){var call=hbEl("a","hb-consult-link","Call practice");call.href="tel:"+number[0].replace(/[^+\d]/g,"");links.append(call);}}if(c.website&&/^https?:\/\//i.test(c.website)){var site=hbEl("a","hb-consult-link","Provider website ↗");site.href=c.website;site.target="_blank";site.rel="noopener noreferrer";links.append(site);}if(links.children.length)a.append(links);
  facts("Referral coordination",[["Scheduling order","referral_order"],["Clinician-confirmed urgency","referral_urgency"],["Readiness","referral_readiness"],["Prerequisites","referral_dependencies"]]);
  [["Care notes","notes"],["Coordination notes","coordination_notes"]].forEach(function(pair){if(c[pair[1]])a.append(HabitatPresentation.disclosure(pair[0],function(body){body.append(hbEl("p","hb-notes",String(c[pair[1]])));}));});
  if(readonly)f.querySelector("[data-hb-edit]").remove();else f.querySelector("[data-hb-edit]").onclick=function(){if(user&&user.id===uid&&activeTab()===tab)editHealthRecord(space,record,uid,cat);};
  mountResidenceAttachments(f,record.id,uid,tab,true);f._draftBaseline=formFingerprint(f);f._draftDirty=false;return;
 }
 if(cat==="Appointments"){a.classList.add("hb-provider-profile");a.append(hbAppointmentIdentity(record,c));}else a.append(hbEl("p",null,hbCategory(record)));
 [["What to say","call_script"],["Questions to ask","call_questions"],["Follow-up date","call_followup"],["Body region","body_region"],["Anatomical structure","anatomy_structure"],["Provider","provider"],["Division","group"],["Status","status"],["Appointment","date"],["Phone","phone"],["Address","address"],["Website","website"],["Insurance","insurance"],["Record type","record_kind"],["Source","clinical_source"],["Biomarker","biomarker"],["Result","result_value"],["Unit","result_unit"],["Reference interval","reference_interval"]].forEach(function(x){if(!c[x[1]]||(cat==="Appointments"&&["provider","status","date","address","website"].includes(x[1])))return;var row=hbEl("div","hb-reader-field");row.append(hbEl("strong",null,x[0]),hbEl("p",null,x[1]==="date"?hbDate(c.date):c[x[1]]));a.append(row);});
 if(cat==="Call Desk"&&c.phone){var phone=String(c.phone).match(/^[+\d().\s-]+/);if(phone){var link=hbEl("a","hb-consult-link","Call "+phone[0].trim());link.href="tel:"+phone[0].replace(/[^+\d]/g,"");a.append(link);}}
 if(hbCategory(record)==="Appointments"){var briefing=hbButton("View briefing ›",function(){hbConsultation(space,record,uid,readonly);},"hb-consult-link");a.append(briefing);if(c.visit_review||(!readonly&&c.status!=="Cancelled"))a.append(hbButton(c.visit_review?"View / edit review":"Review visit",function(){hbVisitReview(space,record,uid,readonly);},"hb-consult-link hb-review-link"));}else if(c.record_kind==="Provider notes"){var summaries=Array.isArray(c.clinical_summary)?c.clinical_summary:[];summaries.forEach(function(g){var sec=hbEl("section","hb-snapshot-group"),ul=hbEl("ul","hb-clinical-bullets");sec.append(hbEl("h4",null,g.label));(g.items||[]).forEach(function(t){ul.append(hbEl("li",null,t));});sec.append(ul);a.append(sec);});a.append(hbEl("p","hb-detail","Summary for navigation; the original clinician note is below."));if(c.notes)a.append(HabitatPresentation.disclosure("Read original provider note",function(body){body.append(hbEl("p","hb-notes hb-original-note",c.notes));}));}else if(c.notes)a.append(hbEl("p","hb-notes",c.notes));
 if(readonly)f.querySelector("[data-hb-edit]").remove();else f.querySelector("[data-hb-edit]").onclick=function(){if(user&&user.id===uid&&activeTab()===tab)editHealthRecord(space,record,uid,hbCategory(record));};
 mountResidenceAttachments(f,record.id,uid,tab,true);f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}
