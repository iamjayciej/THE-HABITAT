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
var healthBodyRegions=["Head & neck","Chest","Abdomen","Pelvis","Back","Arms & hands","Legs & feet","Whole body"];
var healthGroups=["Core & Preventive Care","Specialized Medical Care","Physical Development & Restoration","Extended Performance & Wellness","Care Coordination"];
var healthNav={uid:null,space:null,section:null};
function hbEl(tag,cls,value){var n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function hbButton(label,handler,cls){var b=hbEl("button",cls||"btn ghost",label);b.type="button";b.onclick=handler;return b;}
function hbContent(r){return r.content&&typeof r.content==="object"?r.content:{};}
function hbCategory(r){var c=hbContent(r).category;return healthSections.some(function(x){return x[0]===c;})?c:"Medical History";}
function hbCompare(a,b){var A=hbContent(a),B=hbContent(b);return (Number(A.sort_order)||999)-(Number(B.sort_order)||999)||a.title.localeCompare(b.title);}
async function renderHealthBinder(){
 var root=el("residence-content-health-wellness"),uid=user&&user.id,tab="residence-health-wellness",generation=loadGeneration;
 if(!root||!uid||activeTab()!==tab)return;
 if(healthNav.uid!==uid)healthNav={uid:uid,space:null,section:null};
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
  var mast=hbEl("header","hb-mast"),intro=hbEl("div");intro.append(hbEl("span","hb-kicker",privacy),hbEl("h3","hb-title",healthNav.section||"Your health, in one place"));
  if(!healthNav.section)intro.append(hbEl("p","hb-subtitle","Care, records and recovery."));
  mast.append(intro);
  if(healthNav.section)mast.append(hbButton("← Health Binder",function(){healthNav.section=null;draw();},"hb-back"));
  shell.append(mast);
  if(peer){var chooser=hbEl("select","hb-space-select");chooser.setAttribute("aria-label","Health space");[["own","My health space"],["peer","Shared with me"]].forEach(function(o){var opt=hbEl("option",null,o[1]);opt.value=o[0];chooser.append(opt);});chooser.value=sharedWithMe?"peer":"own";chooser.onchange=function(){healthNav.space=chooser.value;healthNav.section=null;renderHealthBinder();};shell.append(chooser);}
  var team=records.filter(function(r){return hbCategory(r)==="Healthcare Team";}),appointments=records.filter(function(r){return hbCategory(r)==="Appointments";});
  var upcoming=appointments.filter(function(r){var c=hbContent(r);return c.date&&["Scheduled","Confirmed"].includes(c.status)&&new Date(c.date)>=new Date();}).sort(function(a,b){return hbContent(a).date.localeCompare(hbContent(b).date);});
  if(!healthNav.section){
   var explorer=hbEl("section","hb-anatomy");shell.append(explorer);
   explorer.append(hbEl("h3",null,"Body Explorer"));
   var assets={Surface:{Front:"Front body clothed.webp",Side:"Side body clothed.webp",Back:"Back clothed.webp"},Muscles:{Front:"Front Muscles.webp",Side:"Side Muscles.webp",Back:"Back Muscles .webp"},Bones:{Front:"Front Bones.webp",Back:"Back Bones.webp"},Organs:{Front:"Front Organs Full Body.webp"}};
   var layer="Surface",view="Front",selected="Head & neck",request=0;
   var controls=hbEl("div"),angles=hbEl("div"),stage=hbEl("div"),figure=hbEl("div"),img=hbEl("img"),detail=hbEl("div"),note=hbEl("p");
   explorer.style.cssText="background:#f5efdf;color:#243d31;padding:18px;border:1px solid #b59b63;border-radius:12px";
   stage.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px";
   figure.style.cssText="position:relative;aspect-ratio:2/3;background:radial-gradient(ellipse,transparent 48%,#b59b6355 49%,transparent 50%);overflow:hidden";
   img.style.cssText="width:100%;height:100%;object-fit:contain";img.alt="Personal anatomical illustration";figure.append(img);
   detail.setAttribute("aria-live","polite");stage.append(figure,detail);explorer.append(controls,angles,note,stage);
   function showRegion(region){selected=region;detail.replaceChildren(hbEl("h4",null,region));var matches=records.filter(function(r){return hbContent(r).body_region===region;});if(!matches.length)detail.append(hbEl("p",null,"No observations yet."));matches.forEach(function(r){detail.append(hbButton(r.title,function(){if(current()&&chosen)readHealthRecord(chosen.id,r,uid);},"hb-record-title"));});if(!sharedWithMe)detail.append(hbButton("+ Add observation",async function(){var id=await ensureSpace();if(id&&current())editHealthRecord(id,null,uid,"Medical History",region);},"btn"));}
   [["Head & neck",50,15],["Chest",50,32],["Abdomen",50,43],["Pelvis",50,54],["Arms & hands",23,45],["Legs & feet",53,76],["Back",60,35]].forEach(function(p){var dot=hbButton("•",function(){showRegion(p[0]);},"hb-hotspot");dot.title=p[0];dot.setAttribute("aria-label",p[0]);dot.style.cssText="position:absolute;left:"+p[1]+"%;top:"+p[2]+"%;transform:translate(-50%,-50%);border:1px solid #a48643;border-radius:50%;width:26px;height:26px;background:#fff5d5;color:#8b6828;box-shadow:0 0 12px #c5a65c";figure.append(dot);});
   var regions=hbEl("div");healthBodyRegions.forEach(function(region){regions.append(hbButton(region,function(){showRegion(region);},"btn ghost"));});explorer.append(regions);
   async function refresh(){var n=++request;controls.replaceChildren();angles.replaceChildren();Object.keys(assets).forEach(function(k){var x=hbButton(k,function(){layer=k;if(!assets[k][view])view="Front";refresh();},"btn ghost");x.setAttribute("aria-pressed",String(k===layer));controls.append(x);});["Front","Side","Back"].forEach(function(k){var x=hbButton(k,function(){view=k;refresh();},"btn ghost");x.disabled=!assets[layer][k];x.setAttribute("aria-pressed",String(k===view));angles.append(x);});img.removeAttribute("src");note.textContent="Loading private illustration…";if(sharedWithMe){note.textContent="Personal illustrations are available in your own space.";return;}var res=await db.storage.from("habitat-private").createSignedUrl("Anatomy Assets/"+assets[layer][view],60);if(!current()||n!==request)return;if(res.error||!res.data){note.textContent="Private illustration unavailable.";return;}img.src=res.data.signedUrl;note.textContent=layer+" · "+view;}
   showRegion(selected);refresh();
   var stats=hbEl("div","hb-stats");[[team.length,"Care roles"],[team.filter(function(r){return hbContent(r).status==="Confirmed provider";}).length,"Confirmed providers"],[upcoming.length,"Upcoming visits"]].forEach(function(x){var cell=hbEl("div","hb-stat");cell.append(hbEl("strong",null,String(x[0])),hbEl("span",null,x[1]));stats.append(cell);});shell.append(stats);
   if(upcoming.length){var next=hbButton("Next visit: "+upcoming[0].title+" · "+hbDate(hbContent(upcoming[0]).date),function(){healthNav.section="Appointments";draw();},"hb-next");shell.append(next);}
   var grid=hbEl("div","hb-categories");healthSections.forEach(function(s){var b=hbButton("",function(){healthNav.section=s[0];draw();},"hb-category");b.append(hbEl("span","hb-category-title",s[0]),hbEl("span","hb-category-desc",s[1]),hbEl("span","hb-count",records.filter(function(r){return hbCategory(r)===s[0];}).length+" records · →"));grid.append(b);});shell.append(grid);return;
  }
  var key=healthNav.section,rows=records.filter(function(r){return hbCategory(r)===key;});
  var actions=hbEl("div","hb-actions");actions.append(hbButton(key==="Appointments"?"+ Add appointment":key==="Healthcare Team"?"+ Add care role":"+ Add record",function(){add(key);},"btn"));shell.append(actions);
  if(!rows.length){shell.append(hbEl("p","hb-empty","No entries yet."));return;}
  var list=hbEl("div","hb-record-list");shell.append(list);
  function recordCard(r){
   var c=hbContent(r),card=hbEl("article","hb-record"),open=hbButton(r.title,function(){if(current())readHealthRecord(chosen.id,r,uid);},"hb-record-title");card.append(open);
   if(key==="Healthcare Team"){if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));}
   if(key==="Appointments"){if(c.date)card.append(hbEl("p","hb-detail",hbDate(c.date)));if(c.provider)card.append(hbEl("p","hb-detail",c.provider));if(c.status)card.append(hbEl("span","hb-state",c.status));}
   var menu=hbEl("details","quiet-edit"),summary=hbEl("summary",null,"⋯");summary.setAttribute("aria-label","Record options");menu.append(summary,hbButton("Edit",function(){menu.open=false;if(current())editHealthRecord(chosen.id,r,uid,key);}),hbButton("Delete",async function(){menu.open=false;if(!current()||!confirm("Delete this record?"))return;
    var files=await db.storage.from("habitat-private").list(r.id,{limit:1});if(!current())return;
    if(files.error||files.data&&files.data.some(function(x){return x.id;})){showError("Remove attachments before deleting this record.");return;}
    var gone=await db.from("private_space_records").delete().eq("id",r.id).eq("space_id",chosen.id).select("id").single();if(!current())return;if(gone.error){showError("Could not delete record.");return;}renderHealthBinder();}));card.append(menu);list.append(card);
  }
  if(key==="Healthcare Team"){
   healthGroups.concat(["Other"]).forEach(function(g){var group=rows.filter(function(r){var x=hbContent(r).group;return (healthGroups.includes(x)?x:"Other")===g;}).sort(hbCompare);if(!group.length)return;list.append(hbEl("h4","hb-group",g));group.forEach(recordCard);});
  }else if(key==="Appointments"){rows.sort(function(a,b){return String(hbContent(a).date||"9999").localeCompare(String(hbContent(b).date||"9999"));}).forEach(recordCard);}
  else rows.forEach(recordCard);
 }
 draw();
}
function hbDate(v){if(!v)return "";var d=new Date(v);return Number.isNaN(+d)?v:d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});}
function hbOptions(values){return values.map(function(v){return '<option value="'+esc(v)+'">'+esc(v)+'</option>';}).join("");}
function editHealthRecord(space,record,uid,category,region){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=record?hbContent(record):{},cat=record?hbCategory(record):category||"Medical History",team=cat==="Healthcare Team",visit=cat==="Appointments";
 var fields='<label>Title<input name="title" maxlength="200" required autocomplete="off"></label>';
 if(team)fields+='<label>Care division<select name="group">'+hbOptions(healthGroups.concat(["Other"]))+'</select></label>';
 if(team||visit)fields+='<label>Provider / practice<input name="provider" maxlength="200" autocomplete="off"></label><label>Status<select name="status">'+hbOptions(team?["Not selected","Researching","In-network verified","Confirmed provider","Inactive"]:["To schedule","Scheduled","Confirmed","Completed","Cancelled"])+'</select></label><label>Phone<input name="phone" type="tel" maxlength="80" autocomplete="off"></label><label>Address<input name="address" maxlength="300" autocomplete="off"></label><label>Website<input name="website" type="url" maxlength="500" autocomplete="off"></label><label>Insurance verification / source<input name="insurance" maxlength="400" autocomplete="off"></label>';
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
  if(content.website&&!/^https?:\/\//i.test(content.website)){showError("Use an http or https website address.");return;}
  f._saving=true;try{var payload={title:title,content:content},r=record?await db.from("private_space_records").update(payload).eq("id",record.id).eq("space_id",space).select("id").single():await db.from("private_space_records").insert(Object.assign({space_id:space},payload)).select("id").single();
   if(!user||user.id!==uid||activeTab()!==tab||!f.isConnected||el("formOverlay").hidden)return;
   if(r.error){showError("Could not save health record.");return;}closeOv("formOverlay");renderHealthBinder();
  }finally{f._saving=false;}
 });
}
function readHealthRecord(space,record,uid){
 var tab="residence-health-wellness";if(!user||user.id!==uid||activeTab()!==tab)return;
 var c=hbContent(record);
 var f=openForm(record.title,'<article data-hb-reader class="residence-reader"></article><button type="button" data-hb-edit class="btn ghost">Edit record</button><button type="button" class="btn ghost" data-close-form>Close</button>',true),a=f.querySelector("[data-hb-reader]");
 a.append(hbEl("p",null,hbCategory(record)));
 [["Body region","body_region"],["Provider","provider"],["Division","group"],["Status","status"],["Appointment","date"],["Phone","phone"],["Address","address"],["Website","website"],["Insurance","insurance"]].forEach(function(x){if(!c[x[1]])return;var row=hbEl("div","hb-reader-field");row.append(hbEl("strong",null,x[0]),hbEl("p",null,x[1]==="date"?hbDate(c.date):c[x[1]]));a.append(row);});
 if(c.notes)a.append(hbEl("p","hb-notes",c.notes));
 f.querySelector("[data-hb-edit]").onclick=function(){if(user&&user.id===uid&&activeTab()===tab)editHealthRecord(space,record,uid,hbCategory(record));};
 mountResidenceAttachments(f,record.id,uid,tab,true);f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}