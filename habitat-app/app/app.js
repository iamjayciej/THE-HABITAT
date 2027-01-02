/* THE HABITAT — The Shoot Book, live editable app.
   Plain JS, no build step. Data lives in Supabase; this file only reads
   and writes through the tables in the data contract. */

/* ---------- setup ---------- */
var el = function (id) { return document.getElementById(id); };
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

var configured = SUPABASE_URL && SUPABASE_URL.indexOf("YOUR_") !== 0 && SUPABASE_ANON_KEY.indexOf("YOUR_") !== 0;
var db = null;
if (configured && window.supabase) db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ---------- state ---------- */
var user = null, profile = null, isAdmin = false;
var sections = [], cards = [], shoots = [], frames = [], equipment = [], covers = {};
var curSection = null, curIndex = -1, curCard = null, curShoot = null, curDept = null;
var products = [], ideas = [], curProduct = null, prodFilter = "all";
var brands = [], curBrand = null;
var castings = [], castingProfiles = [], castingCreds = [], curShow = null, curCred = null, curCastKind = null, castFilter = "all";
var resources = [], curResource = null, resFilter = "all";
var pressItems = [], curPress = null;
var dossierSections = [], dossierVenues = [], credentialPages = [], musicItems = [];
var curCredPage = null;
var calCursor = new Date(); calCursor.setDate(1);
var selDay = new Date(); selDay.setHours(0, 0, 0, 0);
var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
var DEPTS = ["Camera + Video","Lighting + FX","Audio + Recording","Set + Backdrops","Grip + Support","Devices + Editing"];

/* Headshots copy — Jaycie's own words, from the reference book.
   Fallback only: the sheet renders from shoots.details when present. */
var LOOKS = [
  { n: "01", name: "Neutral", notes: "Neutral, plain top, natural makeup, straight to camera. This is the one for Del Corral and acting submissions." },
  { n: "02", name: "Glam", notes: "Glam, a little more makeup, a little more attitude, still straight to camera." },
  { n: "03", name: "Smile", notes: "Smile, warm real smile, shows her gap. This is the one that feels like her." }
];
var TAKE = ["Shoot 20 to 30 frames", "move a little each time", "chin slightly down", "shoulders back", "eyes straight to camera", "pick the 3 sharpest where her eyes are in focus and her skin is bright"];

/* Card fields with no column in the data contract (outfit, hair, face,
   nails, pose, set) are kept as labelled lines inside `notes`, so nothing
   is lost if the backend adds real columns later. */
var EXTRA_LABELS = [
  ["outfit", "Outfit"], ["hair", "Hair"], ["face", "Face / makeup"],
  ["nails", "Nails"], ["pose", "Pose"], ["set", "Set"]
];
function parseExtras(notes) {
  var extras = {}, rest = [];
  String(notes || "").split("\n").forEach(function (line) {
    var hit = null;
    EXTRA_LABELS.forEach(function (pair) { if (line.indexOf(pair[1] + ": ") === 0) hit = pair; });
    if (hit) extras[hit[0]] = line.slice(hit[1].length + 2);
    else rest.push(line);
  });
  return { notes: rest.join("\n").trim(), extras: extras };
}
function packExtras(notes, extras) {
  var out = String(notes || "").trim();
  EXTRA_LABELS.forEach(function (pair) {
    if (extras[pair[0]]) out += (out ? "\n" : "") + pair[1] + ": " + extras[pair[0]];
  });
  return out;
}

/* ---------- overlays / viewer ---------- */
var navStack=[], navRestoring=false, navBack=false;
/* Workspace journey history is session-only and scoped to the signed-in resident. */
var habitatJourney=(function(){
 var owner=null,trail=[];
 function scope(uid){if(owner!==uid){owner=uid;trail=[];}}
 return {
  record:function(uid,from,to){scope(uid);if(from&&from!==to){trail.push(from);if(trail.length>60)trail.shift();}},
  previous:function(uid,current,allowed){scope(uid);while(trail.length){var key=trail.pop();if(key!==current&&allowed(key))return key;}return null;},
  snapshot:function(uid){scope(uid);return trail.slice();},
  restore:function(uid,items){scope(uid);trail=Array.isArray(items)?items.filter(function(k){return typeof k==="string";}).slice(-60):[];},
  reset:function(uid){owner=uid;trail=[];}
 };
})();

function overlayHistoryState(id){return {habitatOverlay:id||null,habitatPage:pageSnapshot(),habitatJourneyOwner:user.id,habitatJourney:habitatJourney.snapshot(user.id),habitatWorkspace:activeTab(),habitatTabBack:!!(history.state&&history.state.habitatTabBack)};}
function openOv(id) { var node=el(id); if(id!=="formOverlay")ensureOverlayMode(node); var fresh=node.hidden;if(fresh&&!navRestoring&&!navBack&&user){try{history.replaceState(overlayHistoryState(navStack[navStack.length-1]),"",location.href);}catch(_){}} node.hidden=false; if(fresh)node.scrollTop=0; navStack=navStack.filter(function(x){return x!==id});navStack.push(id);node.style.zIndex=String(100+navStack.length);document.body.style.overflow="hidden";if(fresh&&!navRestoring&&!navBack&&user){try{history.pushState(overlayHistoryState(id),"",location.href);}catch(_){}} }
window.addEventListener("popstate",async function(e){if(!user)return;if(editorHasChanges()){try{history.pushState(overlayHistoryState("formOverlay"),"","#"+activeTab());}catch(_){}requestEditorExit(function(){history.back();});return;}habitatJourney.restore(user.id,e.state&&e.state.habitatJourneyOwner===user.id?e.state.habitatJourney:null);navBack=true;try{var target=e.state&&e.state.habitatJourneyOwner===user.id?e.state.habitatPage:null;navStack.slice().reverse().forEach(function(id){closeOv(id);});var t=el("tabbtn-"+location.hash.slice(1));if(t&&!t.hidden&&t.style.display!=="none"&&activeTab()!==t.getAttribute("data-tab")){t.click();await loadAll(true);}if(target)restorePage(target); }finally{navBack=false;}});
function closeOv(id, preserveDraft) {
  var wasOpen=!el(id).hidden; if(id==="formOverlay"&&wasOpen){if(navBack||preserveDraft)saveDraft();else if(draftKey){try{localStorage.removeItem(draftKey);sessionStorage.removeItem(draftKey);draftFiles("delete",draftKey).catch(function(){});}catch(_){}}draftKey=null;var closedForm=el("formBody");if(closedForm&&closedForm._privateMode){closedForm.reset();closedForm.replaceChildren();closedForm._privateMode=false;closedForm._draftDirty=false;}} el(id).hidden = true;
  navStack=navStack.filter(function(x){return x!==id});
  if(wasOpen&&!navRestoring&&!navBack&&user&&history.state&&history.state.habitatOverlay===id){try{history.replaceState(overlayHistoryState(navStack[navStack.length-1]),"",location.href);}catch(_){}}
  if (["collectionOverlay","detailOverlay","shootOverlay","equipOverlay","formOverlay","productOverlay","brandOverlay","castingOverlay","resourceOverlay","pressOverlay"].every(function (o) { return el(o).hidden; }))
    document.body.style.overflow = "";
}
document.querySelectorAll("[data-close]").forEach(function (b) {
  b.addEventListener("click", function () { var id=b.getAttribute("data-close");if(id==="formOverlay")requestEditorExit();else if(editorHasChanges())requestEditorExit(function(){closeOv(id);});else closeOv(id); });
});
function viewPhoto(src) { var v=el("viewer");document.body.appendChild(v);el("viewerImg").src=src;v.hidden=false;v.style.zIndex="2147483647"; }
el("viewerClose").addEventListener("click", function () { el("viewer").hidden = true; el("viewerImg").src = ""; });
el("viewer").addEventListener("click", function (e) { if (e.target === el("viewer")) { el("viewer").hidden = true; el("viewerImg").src = ""; } });

function showError(msg) { var f=el("formBody"); if(f&&!el("formOverlay").hidden){var e=f.querySelector("[data-save-error]");if(!e){e=document.createElement("p");e.dataset.saveError="1";e.setAttribute("role","alert");e.style.cssText="color:#000;background:#fff3ed;padding:12px;border:1px solid #9b2828";var btn=f.querySelector("[data-editor-save], [type=submit]");if(btn&&btn.parentNode)btn.parentNode.before(e);else f.appendChild(e);}e.textContent=msg||"";e.hidden=!msg;} var b = el("appError"); if (!msg) { b.hidden = true; b.textContent = ""; return; } b.textContent = msg; b.hidden = false; }

function pageSnapshot(){var stack=[];var entries=[["collectionOverlay",curSection&&curSection.id],["detailOverlay",curCard&&curCard.id],["shootOverlay",curShoot&&curShoot.id],["equipOverlay",curDept],["productOverlay",curProduct&&curProduct.id],["brandOverlay",curBrand&&curBrand.id],["castingOverlay",curCastKind==="credential"?curCred&&curCred.id:curShow&&curShow.id],["resourceOverlay",curResource&&curResource.id],["pressOverlay",curPress&&curPress.id]];entries.forEach(function(e){if(e[1]&&!el(e[0]).hidden)stack.push({kind:e[0],id:e[1],credential:curCastKind==="credential",group:e[0]==="collectionOverlay"?curCollectionGroup:null,scroll:el(e[0]).scrollTop});});return {tab:activeTab(),health:typeof healthNav!=="undefined"?{section:healthNav.section,room:healthNav.room,region:healthNav.region,layer:healthNav.layer,view:healthNav.view,organIndex:healthNav.organIndex}:null,vanity:typeof vanityArea!=="undefined"?vanityArea:null,stack:stack,scroll:window.scrollY,editor:!el("formOverlay").hidden?el("formTitle").textContent:null,editorRef:!el("formOverlay").hidden?currentEditor:null};}
function rememberPage(){if(!user)return;try{var snapshot=JSON.stringify(pageSnapshot());sessionStorage.setItem("habitat-page:"+user.id,snapshot);localStorage.setItem("habitat-page:"+user.id,snapshot);saveDraft();}catch(_){}}
function restorePage(saved){if(!saved||saved.tab!==activeTab())return;navRestoring=true;try{(saved.stack||[]).forEach(function(p){var x;switch(p.kind){case "collectionOverlay":x=sections.find(function(a){return a.id===p.id});if(x)openCollection(x,p.group);break;case "detailOverlay":x=cards.find(function(a){return a.id===p.id});if(x){var sec=sections.find(function(a){return a.id===x.section_id});if(sec){if(!curSection||curSection.id!==sec.id)openCollection(sec);openDetail(sectionCards(sec.id).findIndex(function(a){return a.id===p.id}));}}break;case "shootOverlay":x=shoots.find(function(a){return a.id===p.id});if(x)openShoot(x);break;case "equipOverlay":openEquip(p.id);break;case "productOverlay":openProductDetail(p.id);break;case "brandOverlay":openBrandDetail(p.id);break;case "castingOverlay":if(p.credential)openCredentialDetail(p.id);else openCastingDetail(p.id);break;case "resourceOverlay":openResourceDetail(p.id);break;case "pressOverlay":openPressDetail(p.id);break;}if(!el(p.kind).hidden)el(p.kind).scrollTop=p.scroll||0;});window.scrollTo(0,saved.scroll||0);if(saved.editorRef&&isAdmin){restoreEditor(saved.editorRef);}else if(saved.editor&&isAdmin){var editors={"Edit card":"editCardBtn","Edit brand":"brandEditBtn","Edit product":"prodEditBtn","Edit resource":"resEditBtn","Edit press":"pressEditBtn","Add a card":"addCardBtn","Add a brand":"addBrandBtn","Add a product":"addProductBtn","Add a resource":"addResourceBtn","Add press":"addPressBtn"};var btn=editors[saved.editor]&&el(editors[saved.editor]);if(btn)btn.click();else if(curShoot&&!el("shootOverlay").hidden&&/edit.*shoot|edit.*call/i.test(saved.editor))openShootForm(curShoot);}}catch(_){}finally{navRestoring=false;}}
window.addEventListener("pagehide",rememberPage);
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")rememberPage();});

/* ---------- auth ---------- */
function applyRole() {
  isAdmin = profile && profile.role === "admin";
  document.body.classList.toggle("role-team", !isAdmin);
  el("whoLabel").textContent = profile && profile.display_name ? profile.display_name : (user ? user.email : "");
  el("rolePill").textContent = isAdmin ? "Admin" : "Team";
  el("rolePill").classList.toggle("team", !isAdmin);
  el("tabbtn-music").hidden = !isAdmin;
  if(el("tabbtn-feeddirector"))el("tabbtn-feeddirector").hidden=!isAdmin;
  if(el("homeMusicLink"))el("homeMusicLink").hidden=!isAdmin;
  if (!isAdmin) { musicItems = []; el("musicItems").replaceChildren(); if (!el("tab-music").hidden) el("tabbtn-storyboard").click(); }
}
async function loadProfile() {
  profile = null;
  if (!user) return;
  var res = await db.from("profiles").select("id,email,role,display_name").eq("id", user.id).maybeSingle();
  if (res.data) profile = res.data;
  else profile = { role: "team", display_name: user.email }; /* no profile row yet: read-only */
}
async function setSession(session, freshLogin) {
  if(window.HabitatFeedDirector)window.HabitatFeedDirector.reset();
  loadedTabs = {}; datasetTimes={}; shootProductCatalog=[];creativeProjects=[];projectReferences=[];projectSessions=[];projectVersions=[];projectPosts=[];shootGear=[];projectSources=[];sections=[];cards=[];shoots=[];frames=[];equipment=[];covers={};products=[];ideas=[];brands=[];castings=[];castingProfiles=[];castingCreds=[];resources=[];pressItems=[];dossierSections=[];dossierVenues=[];credentialPages=[];musicItems=[];discoveryItems=[];pressArtwork={};directoryCovers={};selectedBrandLane=null;selectedPartnershipIndustry=null;prodFilter="all";selectedCredential=null;discoveryCategory="";discoveryStatus="all";curSection=null;curCard=null;curShoot=null;curProduct=null;curBrand=null;curShow=null;curCred=null;curResource=null;curPress=null;isAdmin=false; loadGeneration++;
  if(el("privateSpacesList")){el("privateSpacesList").replaceChildren();var pf=el("privateSpaceForm");pf.reset();delete pf.dataset.spaceId;pf.querySelector("[type=submit]").textContent="Create private space";el("privateSpaceStatus").textContent="";}
  document.querySelectorAll("[data-residence-content]").forEach(function(n){n.replaceChildren();}); if(el("residenceAreas")){el("residenceAreas").replaceChildren();el("residenceStatus").textContent="";}
  if(el("settingsAccountForm")){el("settingsAccountForm").reset();el("settingsPasswordForm").reset();el("settingsAccountEmail").textContent="";el("settingsRole").textContent="";el("settingsAccountStatus").textContent="";el("settingsPasswordStatus").textContent="";el("settingsExportStatus").textContent="";}
  residenceChoice={};if(el("residencePrivacyList"))el("residencePrivacyList").replaceChildren();
  showWorkspaceLoading("",null);
  setHabitatBuildMode(false);
  user = session ? session.user : null;
  el("loginView").hidden = !!user;
  el("appView").hidden = true;
  if (!user) { profile = null; if(realtimeChannel&&db){db.removeChannel(realtimeChannel);realtimeChannel=null;realtimeOn=false;}navRestoring=true; try{navStack.slice().reverse().forEach(function(id){closeOv(id,true);});history.replaceState(null,"",location.pathname+location.search);}finally{navRestoring=false;} return; }
  await loadProfile();
  applyRole();
  setHabitatBuildMode(false);
  var navigationEntry=performance.getEntriesByType("navigation")[0];
  var explicitRefresh=new URL(location.href).searchParams.has("refresh");var resumeNavigation=!freshLogin&&(explicitRefresh||(navigationEntry&&["reload","back_forward"].includes(navigationEntry.type)));
  try{if(!explicitRefresh&&localStorage.getItem("habitat-resume:"+user.id)==="off")resumeNavigation=false;}catch(_){}
  var savedPage=null;
  try{if(resumeNavigation)savedPage=JSON.parse(sessionStorage.getItem("habitat-page:"+user.id)||localStorage.getItem("habitat-page:"+user.id)||"null");}catch(_){}
  try{var home=el("tabbtn-home")?"home":"storyboard";var saved=resumeNavigation?((explicitRefresh&&savedPage&&savedPage.tab)||location.hash.slice(1)||(savedPage&&savedPage.tab)||home):home;var tab=el("tabbtn-"+saved);if(!tab||tab.hidden||(!isAdmin&&saved==="music"))tab=el("tabbtn-"+home);tab.click();}catch(_){} 
  if(explicitRefresh&&savedPage&&savedPage.tab===activeTab()){if(typeof healthNav!=="undefined"&&savedPage.health&&savedPage.tab==="residence-health-wellness")Object.assign(healthNav,savedPage.health,{uid:user.id});if(savedPage.tab==="residence-personal-routines"){vanityPositionOwner=user.id;vanityArea=savedPage.vanity||null;vanityPosition=null;}}
  await loadAll();
  el("appView").hidden = false;
  restorePage(savedPage);
  subscribeRealtime();
  var entryUrl=new URL(location.href);if(explicitRefresh){entryUrl.searchParams.delete("refresh");history.replaceState(history.state,"",entryUrl.pathname+entryUrl.search+entryUrl.hash);}if(entryUrl.searchParams.get("open")==="free-will"){entryUrl.searchParams.delete("open");history.replaceState(history.state,"",entryUrl.pathname+entryUrl.search+entryUrl.hash);openFreeWill(true);}
}
el("loginForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  var err = el("loginError"); err.hidden = true;
  if (!configured) { err.textContent = "Add your Supabase URL and anon key in the CONFIG block at the top of index.html first."; err.hidden = false; return; }
  el("loginBtn").disabled = true;
  var res = await db.auth.signInWithPassword({ email: el("loginEmail").value.trim(), password: el("loginPassword").value });
  el("loginBtn").disabled = false;
  if (res.error) { err.textContent = res.error.message; err.hidden = false; return; }
  await setSession(res.data.session,true);
});
el("signOutBtn").addEventListener("click", async function () { if(editorHasChanges()){requestEditorExit(function(){el("signOutBtn").click();});return;} await disconnectFreeWillOnSignOut(); await db.auth.signOut(); await setSession(null); });

/* ---------- data ---------- */
var tabDatasets = {storyboard:[0,1,2,3,19,20],callsheets:[2,3,4,10,18,19,20,21,22,23,24,25],equipment:[4,5],partnerships:[6,7,8,19,25],ideabank:[6,7,8,19,25],feeddirector:[7],brands:[6,7,8,19,25],casting:[9,10,11,18,19],resources:[12],press:[13],dossier:[8,13,14,15,16],credentials:[8,13,14,15,16],music:[17,19,25]};
var loadedTabs = {}, loadGeneration = 0, shootProductCatalog=[],datasetTimes={},dataFreshMs=90000;
var creativeProjects=[],projectReferences=[],projectSessions=[],projectVersions=[],projectPosts=[],shootGear=[],projectSources=[];
function activeTab(){var t=document.querySelector(".tab[data-tab][aria-selected=true]");return t?t.getAttribute("data-tab"):"storyboard";}
/* Prevent incomplete first-load data from appearing as an empty workspace or being used in editors. */
var loadingPanel=null;
function showWorkspaceLoading(key,mode){
 var status=el("workspaceLoadStatus");
 if(loadingPanel){loadingPanel.inert=false;loadingPanel.style.visibility="";loadingPanel.removeAttribute("aria-busy");loadingPanel=null;}
 if(!status)return;
 status.replaceChildren();status.hidden=true;
 if(!mode)return;
 var panel=el("tab-"+key);if(panel){loadingPanel=panel;panel.inert=true;panel.style.visibility="hidden";panel.setAttribute("aria-busy","true");}
 status.hidden=false;
 var msg=document.createElement("span");msg.textContent=mode==="error"?"Could not load this page.":"Loading…";status.append(msg);
 if(mode==="error"){var retry=document.createElement("button");retry.type="button";retry.className="btn ghost";retry.textContent="Retry";retry.onclick=function(){loadAll();};status.append(retry);}
}
async function loadAll(reuse) {
  if (!user) return;
  var key=activeTab(), generation=++loadGeneration, uid=user.id;
  var legacy=!["explore","care","records"].includes(key)&&key!=="home"&&key!=="settings"&&key!=="residence"&&!key.startsWith("residence-");
  showWorkspaceLoading(key,legacy&&!loadedTabs[key]?"loading":null);
  if((key==="music"||key==="feeddirector")&&!isAdmin){showWorkspaceLoading(key,null);return;}
  if(key==="care"||key==="records"){if(typeof renderSanctuary==="function")await renderSanctuary(key,generation,uid);return;}
  if(["home","explore"].includes(key)){return;}
  if(key==="settings"){await renderPrivateSettings();return;}
  if(key==="residence"||key.startsWith("residence-")){await renderResidence();return;}
  if(!reuse)datasetTimes={};
  var requests=[function(){return db.from("sections").select("*").order("sort_order", { ascending: true });},
function(){return (async function () {
      var all=[],offset=0,size=500;
      function page(n){return db.from("cards").select("*").order("sort_order",{ascending:true}).order("id",{ascending:true}).range(n,n+size-1);}
      var first=await page(0);if(first.error)return first;all=first.data||[];if(all.length<size)return {data:all,error:null};offset=size;
      while(true){var batch=await Promise.all([page(offset),page(offset+size)]);for(var part of batch){if(part.error)return part;all=all.concat(part.data||[]);if((part.data||[]).length<size)return {data:all,error:null};}offset+=2*size;}
    })();},
function(){return db.from("shoots").select("*").order("shoot_date", { ascending: true, nullsFirst: true });},
function(){return db.from("shoot_frames").select("*").order("look_order", { ascending: true });},
function(){return db.from("equipment").select("*").order("name", { ascending: true });},
function(){return db.from("board_covers").select("*");},
function(){return db.from("products").select("*").order("sort_order", { ascending: true });},
function(){return db.from("ideas").select("*").order("sort_order", { ascending: true });},
function(){return db.from("brands").select("*").order("sort_order", { ascending: true });},
function(){return db.from("casting_profiles").select("*").order("sort_order", { ascending: true });},
function(){return db.from("castings").select("*").order("sort_order", { ascending: true });},
function(){return db.from("casting_credentials").select("*").order("sort_order", { ascending: true });},
function(){return db.from("resources").select("*").order("sort_order", { ascending: true });},
function(){return db.from("press").select("*").order("year", { ascending: false, nullsFirst: false }).order("sort_order", { ascending: true });},
function(){return db.from("dossier_sections").select("*").order("sort_order", { ascending: true });},
function(){return db.from("dossier_venues").select("*").order("sort_order", { ascending: true });},
function(){return db.from("credentials").select("*").order("sort_order", { ascending: true });},
function(){return db.from("music_items").select("*").order("sort_order", { ascending: true });},function(){return db.from("opportunities").select("*").order("created_at",{ascending:false});},function(){return db.from("projects").select("*").order("created_at");},function(){return db.from("project_cards").select("project_id,card_id,cards(id,title,image_url)");},function(){return db.from("sessions").select("*").order("session_date");},function(){return db.from("versions").select("*").order("created_at");},function(){return db.from("posts").select("*").order("post_date");},function(){return db.from("shoot_gear").select("*");},function(){return db.from("project_sources").select("id,project_id,idea_id,music_item_id,brand_id,product_id,ideas(id,title),music_items(id,title),brands(id,name),products(id,name)");}];
  var ids=Array.from(new Set(tabDatasets[key]||[]));
  if(key==="storyboard"&&isAdmin){requests[26]=function(){return db.from("products").select("id,name,shop,product_url").order("name");};ids.push(26);}
  function fresh(k){return reuse&&Date.now()-(datasetTimes[k]||0)<dataFreshMs;}
  ids=ids.filter(function(i){return !fresh(i);});
  var needArtwork=["press","dossier","credentials"].includes(key)&&!fresh("artwork"),needDirectory=key==="resources"&&!fresh("directory");
  if(reuse&&loadedTabs[key]&&!ids.length&&!needArtwork&&!needDirectory){showWorkspaceLoading(key,null);return;}
  var results;try{results=await Promise.all(ids.map(async function(i){return {i:i,result:await requests[i]()};}));}catch(e){if(user&&user.id===uid&&generation===loadGeneration)showWorkspaceLoading(key,loadedTabs[key]?null:"error");return;}
  if(!user||user.id!==uid||generation!==loadGeneration)return;
  var failed=false;
  results.forEach(function(entry){var i=entry.i,r=entry.result;if(r.error){failed=true;showError("Could not load workspace: "+r.error.message);return;}datasetTimes[i]=Date.now();var data=r.data||[];switch(i){case 0: sections = data; break;
case 1: cards = data; break;
case 2: shoots = data; break;
case 3: frames = data; break;
case 4: equipment = data; break;
case 5: covers = {}; data.forEach(function(c){covers[c.dept]=c;}); break;
case 6: products = data; break;
case 7: ideas = data; break;
case 8: brands = data; break;
case 9: castingProfiles = data; break;
case 10: castings = data; break;
case 11: castingCreds = data; break;
case 12: resources = data; break;
case 13: pressItems = data; break;
case 14: dossierSections = data; break;
case 15: dossierVenues = data; break;
case 16: credentialPages = data; break;
case 17: musicItems = data; break;case 18: discoveryItems=data;break;case 19: creativeProjects=data;break;case 20: projectReferences=data;break;case 21: projectSessions=data;break;case 22: projectVersions=data;break;case 23: projectPosts=data;break;case 24: shootGear=data;break;case 25: projectSources=data;break;case 26:shootProductCatalog=data;break;}});
  if(needArtwork){await loadPressArtwork();if(!user||user.id!==uid||generation!==loadGeneration)return;datasetTimes.artwork=Date.now();}
  if(needDirectory){await loadDirectoryCovers();if(!user||user.id!==uid||generation!==loadGeneration)return;datasetTimes.directory=Date.now();}
  if(!failed)loadedTabs[key]=true;
  if(failed&&!loadedTabs[key]){showWorkspaceLoading(key,"error");return;}
  showWorkspaceLoading(key,null);
  renderAll();
}

/* Realtime: Jacob sees Jaycie's edits instantly, no refresh. */
var realtimeOn = false, realtimeChannel=null, workspaceRefreshTimer=null;
function refreshWorkspaceSoon(){if(!user||el("appView").hidden)return;clearTimeout(workspaceRefreshTimer);workspaceRefreshTimer=setTimeout(function(){if(user&&!el("appView").hidden&&!editorHasChanges())loadAll();},200);}
window.addEventListener("focus",refreshWorkspaceSoon);
document.addEventListener("visibilitychange",function(){if(!document.hidden)refreshWorkspaceSoon();});
function subscribeRealtime() {
  if (realtimeOn || !db) return;
  realtimeOn = true;
  var ch = realtimeChannel = db.channel("habitat-book");
  ["sections", "cards", "shoots", "shoot_frames", "equipment", "board_covers", "products", "ideas", "brands", "casting_profiles", "castings", "casting_credentials", "resources", "press", "dossier_sections", "dossier_venues", "credentials", "music_items","projects","project_cards","sessions","versions","posts","shoot_gear","project_sources","opportunities"].forEach(function (t) {
    ch.on("postgres_changes", { event: "*", schema: "public", table: t }, refreshWorkspaceSoon);
  });
  ch.subscribe();
}

/* ---------- render: stats + tabs ---------- */
function quietActions(root){
 if(!isAdmin||!root)return;
 root.querySelectorAll(".shoot-fit-stack").forEach(function(w){
 if(w.querySelector(".quiet-edit"))return;
 var actions=Array.from(w.children).slice(1).filter(function(b){return b.tagName==="BUTTON";});
 if(!actions.length)return;
 var menu=document.createElement("details");menu.className="quiet-edit";var toggle=document.createElement("summary");toggle.textContent="⋯";toggle.setAttribute("aria-label","Edit content");menu.appendChild(toggle);
 actions.forEach(function(b){b.style.width="100%";menu.appendChild(b);b.addEventListener("click",function(){menu.open=false;});});w.appendChild(menu);
 });
 root.querySelectorAll("button[data-edit-item],button[data-edit-idea],button[data-edit-profile],button[data-edit-cred]").forEach(function(b){if(b.closest(".quiet-edit"))return;var m=document.createElement("details");m.className="quiet-edit";var t=document.createElement("summary");t.textContent="⋯";t.setAttribute("aria-label","Edit content");m.appendChild(t);b.replaceWith(m);m.appendChild(b);b.addEventListener("click",function(){m.open=false;});});
}
function renderAll() {
  var empty = !sections.length && !cards.length && !shoots.length && !equipment.length && !products.length;
  el("emptyState").hidden = true;
  /* stats are computed from shoot frames */
  var ready = frames.filter(function (f) { return !f.shot; }).length;
  var shot = frames.filter(function (f) { return f.shot; }).length;
  var posted = frames.filter(function (f) { return f.posted; }).length;
  el("statReady").textContent = ready;
  el("statShot").textContent = shot;
  el("statPosted").textContent = posted;
  var jobs = {storyboard:renderSections,callsheets:function(){renderCreativeProjects();renderCal();renderTray();},equipment:renderEquipment,partnerships:renderPartnerships,ideabank:renderIdeaBank,feeddirector:function(){if(window.HabitatFeedDirector)window.HabitatFeedDirector.render();},brands:renderBrandBoard,casting:renderDiscovery,resources:renderResources,press:renderPress,dossier:renderDossier,credentials:renderCredentials,music:renderMusic,settings:renderPrivateSettings,residence:renderResidence}; if(activeTab().startsWith("residence-"))jobs[activeTab()]=renderResidence;
  var active = document.querySelector(".tab[data-tab][aria-selected=true]");
  var key = active ? active.getAttribute("data-tab") : "storyboard";
  if (jobs[key]) jobs[key]();
  quietActions(el('tab-'+key));

}
document.querySelectorAll(".tab[data-tab]").forEach(function (t) {
  t.addEventListener("click", function () {
    if(editorHasChanges()&&!navRestoring&&!navBack&&!el("appView").hidden){requestEditorExit(function(){t.click();});return;}
    if(user&&profile&&!el("appView").hidden&&!navBack&&!navRestoring)habitatJourney.record(user.id,activeTab(),t.getAttribute("data-tab"));
    if(user&&profile&&!el("appView").hidden){var priorNavBack=navBack;navBack=true;try{navStack.slice().reverse().forEach(function(id){closeOv(id);});}finally{navBack=priorNavBack;}}
    document.querySelectorAll(".tab[data-tab]").forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
    if(el("habitatBack"))el("habitatBack").hidden=t.getAttribute("data-tab")==="home";
    ["home", "university", "explore", "care", "records", "storyboard", "callsheets", "equipment", "partnerships", "ideabank", "feeddirector", "brands", "casting", "resources", "press", "dossier", "credentials", "music", "settings", "residence", "residence-health-wellness", "residence-heirloom", "residence-bayou-blend", "residence-home-management", "residence-personal-routines", "residence-apothecary"].forEach(function (k) { if(el("tab-" + k))el("tab-" + k).hidden = k !== t.getAttribute("data-tab"); });
    try { if (user) { var dest=t.getAttribute("data-tab"),same=location.hash==="#"+dest,replace=navBack||el("appView").hidden||same;var canBack=replace?(!el("appView").hidden&&!!(history.state&&history.state.habitatTabBack)):true;if(!navBack)history[replace?"replaceState":"pushState"]({habitatTabBack:canBack,habitatJourneyOwner:user.id,habitatJourney:habitatJourney.snapshot(user.id),habitatWorkspace:dest}, "", "#" + dest); localStorage.setItem("habitat-tab:" + user.id, t.getAttribute("data-tab")); } } catch (_) {}
    window.scrollTo(0, 0);
    if (user && profile && !el("appView").hidden) { if (loadedTabs[activeTab()]) renderAll(); loadAll(true); }
  });
});

/* ---------- storyboard ---------- */

// Image framing is stored with each reference; square card geometry is unchanged.
function fitPosition(c){var t=(c.creative_tags||[]).find(function(x){return /^__image_fit:\d+:\d+(?::\d+)?$/.test(x);});return t?t.split(":").slice(1).map(Number):[50,50,100];}
function fitStyle(c){var p=fitPosition(c);return ' style="object-position:'+p[0]+'% '+p[1]+'%;transform-origin:'+p[0]+'% '+p[1]+'%;transform:scale('+((p[2]||100)/100)+')"';}
function adjustImageFit(c,sectionMode){
 if(!isAdmin||!c)return;
 var p=sectionMode?(String(c.cover_position||"50% 50% 100").match(/\d+/g)||[50,50]).map(Number):fitPosition(c);
 p[2]=p[2]||100;var d=document.createElement("div");d.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#f6efe3d9;display:flex;align-items:center;justify-content:center;padding:16px";
 d.innerHTML='<div style="background:#faf6ed;color:#000;border:2px solid #b79540;border-radius:10px;padding:16px;width:min(100%,380px);max-height:90vh;overflow:auto"><h3>Adjust image fit</h3><div style="aspect-ratio:1;overflow:hidden;border:1px solid #b79540;touch-action:none"><img style="width:100%;height:100%;object-fit:cover;display:block;pointer-events:none"></div><label>Horizontal <input type="range" min="0" max="100" style="width:100%"></label><label>Vertical <input type="range" min="0" max="100" style="width:100%"></label><label>Zoom <input type="range" min="100" max="250" style="width:100%"></label><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-reset>Reset</button><button class="btn ghost" data-cancel>Cancel</button><button class="btn" data-save>Save fit</button></div><p data-error></p></div>';
 var img=d.querySelector("img"), sliders=d.querySelectorAll("input"), save=d.querySelector("[data-save]");img.src=sectionMode?c.cover_url:c.image_url;
 function paint(){img.style.objectPosition=p[0]+"% "+p[1]+"%";sliders[0].value=p[0];sliders[1].value=p[1];sliders[2].value=p[2];img.style.transformOrigin=p[0]+"% "+p[1]+"%";img.style.transform="scale("+(p[2]/100)+")";}
 sliders.forEach(function(x,i){x.oninput=function(){p[i]=Number(x.value);paint();};});
 var drag=img.parentElement,start;drag.onpointerdown=function(e){start=[e.clientX,e.clientY,p[0],p[1]];drag.setPointerCapture(e.pointerId);};drag.onpointermove=function(e){if(!start)return;p=[Math.max(0,Math.min(100,Math.round(start[2]-(e.clientX-start[0])/2))),Math.max(0,Math.min(100,Math.round(start[3]-(e.clientY-start[1])/2))),p[2]];paint();};drag.onpointerup=drag.onpointercancel=function(){start=null;};
 d.querySelector("[data-reset]").onclick=function(){p=[50,50,100];paint();};d.querySelector("[data-cancel]").onclick=function(){d.remove();};
 save.onclick=async function(){save.disabled=true;try{var payload=sectionMode?{cover_position:p[0]+"% "+p[1]+"% "+p[2]}:{creative_tags:(c.creative_tags||[]).filter(function(t){return !t.startsWith("__image_fit:");}).concat("__image_fit:"+p.join(":"))};var res=await db.from(sectionMode?"sections":"cards").update(payload).eq("id",c.id).select().single();if(res.error)throw res.error;Object.assign(c,payload);d.remove();renderSections();if(!sectionMode&&curSection){openCollection(curSection,curCollectionGroup);if(curCard&&curCard.id===c.id&&!el("detailOverlay").hidden)openDetail(curIndex);}}catch(e){d.querySelector("[data-error]").textContent=e.message||String(e);save.disabled=false;}};
 document.body.appendChild(d);paint();
}

function sectionCards(id) { return cards.filter(function (c) { return c.section_id === id; }); }
function renderSections() {
  var g = el("sectionGrid"); g.innerHTML = "";
  sections.forEach(function (s) {
    var list = sectionCards(s.id);
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "seccard";
    btn.setAttribute("aria-label", "Open the " + s.label + " section, " + list.length + " cards");
    var img = s.cover_url
      ? '<img src="' + esc(s.cover_url) + '" alt="" loading="lazy"' + (s.cover_position ? ' style="object-position:' + esc(s.cover_position.split(' ').slice(0,2).join(' ')) + ';transform-origin:'+esc(s.cover_position.split(' ').slice(0,2).join(' '))+';transform:scale('+((Number(s.cover_position.split(' ')[2])||100)/100)+')"' : "") + ">"
      : '<span class="nocover">' + esc(s.label) + "</span>";
    btn.innerHTML = '<span class="ph">' + img + '</span>' +
      '<span class="rule" style="display:block"></span>' +
      '<span class="foot"><span class="nm">' + esc(s.label) + '<span style="display:block;font-size:11px;color:#000;font-weight:400;margin-top:4px;letter-spacing:normal">' + list.length + ' cards</span></span><span class="disc" aria-hidden="true">&rarr;</span></span>';
    btn.addEventListener("click", function () { openCollection(s); });
    if(isAdmin){var wrap=document.createElement("div"),fit=document.createElement("button");fit.className="btn ghost";fit.type="button";fit.dataset.buildOnly="";fit.textContent="Adjust image fit";fit.style.width="100%";fit.onclick=function(){adjustImageFit(s,true);};wrap.classList.add("shoot-fit-stack");var change=document.createElement("button");change.type="button";change.className="btn ghost";change.textContent="Change cover";change.onclick=function(){chooseSectionCover(s);};wrap.append(btn);universalMenu(wrap,[["Edit section",function(){adminSection(s);}],["Change cover",function(){chooseSectionCover(s);}],["Adjust image fit",function(){adjustImageFit(s,true);}]]);g.appendChild(wrap);}else g.appendChild(btn);
  });
}

function exportStoryboard(s){
  var list=sectionCards(s.id),w=window.open("","_blank");
  if(!w){alert("Allow pop-ups to open the printable contact sheet.");return;}
  var d=w.document;
  d.open();d.write('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(s.label)+' - Storyboard</title><style>body{font:14px system-ui;background:#fff;color:#000;margin:16px}header{position:sticky;top:0;background:white;padding:6px;z-index:2;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px}button{padding:6px 10px}header p{margin:0}main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}figure{margin:0;break-inside:avoid;border:0;padding:2px}img{width:100%;height:150px;object-fit:contain;display:block}figcaption{font-size:10px;overflow-wrap:anywhere}@media print{header{display:none}body{margin:0}main{gap:5px}img{height:36mm}figure{break-inside:avoid} @page{size:A4;margin:10mm}}</style></head><body><header><strong>'+esc(s.label)+' · '+list.length+' cards</strong><p id="progress">Loading images…</p><button id="print" disabled>Print / Save PDF</button></header><h1>'+esc(s.label)+'</h1><main id="sheet"></main></body></html>');d.close();
  var done=0,failed=0,queue=list.slice(),active=0;
  function status(){d.getElementById("progress").textContent=done+" / "+list.length+" checked · "+failed+" unavailable";d.getElementById("print").disabled=done!==list.length;}
  d.getElementById("print").onclick=function(){w.print();};
  var entries=list.map(function(c,i){var f=d.createElement("figure"),im=d.createElement("img"),cap=d.createElement("figcaption");im.alt="Image unavailable";cap.textContent="#"+(i+1)+" · "+c.id;f.appendChild(im);f.appendChild(cap);d.getElementById("sheet").appendChild(f);return {im:im,url:c.image_url};});
  var next=0;
  function pump(){while(active<8&&next<entries.length){(function(e){active++;var finished=false;function finish(ok){if(finished)return;finished=true;active--;done++;if(!ok)failed++;status();pump();}e.im.onload=function(){finish(true);};e.im.onerror=function(){finish(false);};if(e.url)e.im.src=e.url;else finish(false);})(entries[next++]);}status();}
  pump();
}

var curCollectionGroup=null;
var poseCoverPicks={"Bending & Arching":"37ae32e4","Facial Expressions":"ec85b64e","Group Poses":"9f353a3b","Kneeling":"f37aab44","Lying Down":"6460d83f","Movement":"38a6309a","Portraits":"b7536432","Pose Guides":"dec116ab","Props & Furniture":"739685dd","Sitting":"35963df6","Squatting":"8486d59d","Standing":"cf668e48"};
function groupCover(entry,s){var photos=entry[1].filter(function(x){return x.c.image_url;});var chosen=photos.map(function(x){return {x:x,stamp:Math.max(0,...(x.c.creative_tags||[]).filter(function(t){return t.indexOf("__group_cover:")===0;}).map(function(t){return Number(t.slice("__group_cover:".length))||0;}))};}).sort(function(a,b){return b.stamp-a.stamp;});if(chosen.length&&chosen[0].stamp)return chosen[0].x;return photos.find(function(x){return String(s.label).toLowerCase()==="poses"&&x.c.id.indexOf(poseCoverPicks[entry[0]]||"~")===0;})||photos[0]||entry[1][0];}
async function setGroupCover(card,button){if(!isAdmin)return;var section=curSection,group=curCollectionGroup;button.disabled=true;button.textContent="Saving…";try{var peers=sectionCards(section.id).filter(function(c){return (c.primary_group||"Ungrouped")===group;});var stamp=Math.max(Date.now(),...peers.flatMap(function(c){return (c.creative_tags||[]).filter(function(t){return t.indexOf("__group_cover:")===0;}).map(function(t){return Number(t.slice(14))||0;});}))+1;var tags=(card.creative_tags||[]).filter(function(t){return t.indexOf("__group_cover:")!==0;});tags.push("__group_cover:"+stamp);var res=await db.from("cards").update({creative_tags:tags}).eq("id",card.id).select("id,creative_tags").single();if(res.error)throw res.error;card.creative_tags=res.data.creative_tags;for(var peer of peers){if(peer.id===card.id)continue;var clean=(peer.creative_tags||[]).filter(function(t){return t.indexOf("__group_cover:")!==0;});if(clean.length===(peer.creative_tags||[]).length)continue;var cleared=await db.from("cards").update({creative_tags:clean}).eq("id",peer.id);if(cleared.error)throw cleared.error;peer.creative_tags=clean;}if(curSection===section&&curCollectionGroup===group)openCollection(section,group);}catch(e){button.disabled=false;button.textContent="Retry cover";alert("Could not finish changing group cover: "+(e.message||e));}}
function openCollection(s) {
  curSection = s;
  el("colTitle").textContent = s.label;
  var list = sectionCards(s.id);
  el("colSub").textContent = list.length + " cards · tap a card to see it up close";
  var g = el("colGrid"); g.innerHTML = "";
  var exportBtn=el("storyboardExportBtn");if(!exportBtn){exportBtn=document.createElement("button");exportBtn.id="storyboardExportBtn";exportBtn.type="button";exportBtn.className="btn ghost";exportBtn.style.cssText="font-size:11px;padding:6px 10px;align-self:flex-end;width:auto;margin:4px 0 10px";exportBtn.textContent="Export PDF";exportBtn.setAttribute("aria-label","Export contact sheet");g.parentNode.insertBefore(exportBtn,g);}exportBtn.onclick=function(){exportStoryboard(s);};
  var addPhotos=el("collectionAddPhotos");if(!addPhotos){addPhotos=document.createElement("button");addPhotos.id="collectionAddPhotos";addPhotos.type="button";addPhotos.className="btn";addPhotos.textContent="+ Add photos";g.parentNode.insertBefore(addPhotos,exportBtn);}addPhotos.hidden=!isAdmin;addPhotos.classList.add("admin-only");addPhotos.onclick=function(){if(isAdmin)el("addCardBtn").click();};
  var grouped = list.some(function(c){return !!c.primary_group;});
  var buckets = new Map();
  list.forEach(function(c,i){var key=c.primary_group||"Ungrouped";if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({c:c,i:i});});
  var ordered=Array.from(buckets.entries()).sort(function(a,b){return a[0]==="Ungrouped"?1:b[0]==="Ungrouped"?-1:a[0].localeCompare(b[0]);});
  var selected=arguments.length>1?arguments[1]:null;
  if(!buckets.has(selected))selected=null;
  curCollectionGroup=selected;
  var back=el("collectionGroupBack");if(!back){back=document.createElement("button");back.id="collectionGroupBack";back.type="button";back.className="btn ghost";g.parentNode.insertBefore(back,g);}back.hidden=!selected;back.style.display=selected?"":"none";back.textContent="← All "+s.label+" groups";back.onclick=function(){openCollection(s);};
  if(grouped&&!selected){
    el("colSub").textContent=list.length+" cards · "+buckets.size+" groups";
    ordered.forEach(function(entry){
      var cover=groupCover(entry,s);
      var b=document.createElement("button");b.type="button";b.className="seccard";
      b.innerHTML='<span class="ph">'+(cover.c.image_url?'<img src="'+esc(cover.c.image_url)+'" alt="" loading="lazy"'+fitStyle(cover.c)+'>':'<span class="nocover">'+esc(entry[0])+'</span>')+'</span><span class="rule" style="display:block"></span><span class="foot"><span class="nm">'+esc(entry[0])+'<span style="display:block;font-size:11px;color:#000;font-weight:400;margin-top:4px;letter-spacing:normal">'+entry[1].length+' cards</span></span><span class="disc" aria-hidden="true">&rarr;</span></span>';
      var shell=document.createElement("div");shell.className="seccard";shell.innerHTML=b.innerHTML;var photo=shell.querySelector(".ph"),foot=shell.querySelector(".foot");photo.setAttribute("role","button");photo.tabIndex=0;photo.style.cursor="zoom-in";photo.onclick=function(e){e.stopPropagation();if(cover.c.image_url)viewPhoto(cover.c.image_url);else openCollection(s,entry[0]);};photo.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();photo.click();}};foot.setAttribute("role","button");foot.tabIndex=0;foot.style.cursor="pointer";foot.onclick=function(){openCollection(s,entry[0]);};foot.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();foot.click();}};if(isAdmin&&cover.c.image_url){var fit=document.createElement("button");fit.type="button";fit.className="btn ghost";fit.dataset.buildOnly="";fit.textContent="Adjust cover fit";fit.style.cssText="width:100%;margin-top:4px";fit.onclick=function(){adjustImageFit(cover.c,false);};var wrap=document.createElement("div");wrap.classList.add("shoot-fit-stack");wrap.appendChild(shell);wrap.appendChild(fit);g.appendChild(wrap);}else g.appendChild(shell);
    });
  }else{
    if(selected){el("colTitle").textContent=selected;el("colSub").textContent=s.label+" · "+buckets.get(selected).length+" cards";}
    (selected?buckets.get(selected):list.map(function(c,i){return {c:c,i:i};})).forEach(function(item){var c=item.c,i=item.i;
    var b = document.createElement("button");
    b.type = "button"; b.className = "cardtile";
    b.setAttribute("aria-label", "View " + s.label + " card " + (i + 1) + " of " + list.length);
    b.innerHTML = '<span class="ph"><img src="' + esc(c.image_url || "") + '" alt="" loading="lazy"'+fitStyle(c)+'>' + '</span>' +
      '<span class="tf"><span>' + esc(c.title || s.label) + (c.video_url ? '<span class="vidbadge">▶ Video</span>' : "") + '</span><span>#' + (i + 1) + "</span></span>";
    b.addEventListener("click", function () { openDetail(i); });
    if(selected&&isAdmin&&c.image_url){var wrap=document.createElement("div");wrap.classList.add("shoot-fit-stack");wrap.appendChild(b);var pick=document.createElement("button");pick.type="button";pick.className="btn ghost";pick.style.cssText="width:100%;font-size:11px;margin-top:4px";pick.dataset.buildOnly="";pick.textContent=groupCover([selected,buckets.get(selected)],s).c.id===c.id?"Current cover":"Use as group cover";pick.disabled=pick.textContent==="Current cover";pick.onclick=function(e){e.preventDefault();e.stopPropagation();setGroupCover(c,pick);};wrap.appendChild(pick);var fit=document.createElement("button");fit.type="button";fit.className="btn ghost";fit.dataset.buildOnly="";fit.textContent="Adjust image fit";fit.style.cssText="width:100%;margin-top:4px";fit.onclick=function(){adjustImageFit(c,false);};wrap.appendChild(fit);g.appendChild(wrap);}else g.appendChild(b);
    });
  }
  openOv("collectionOverlay");
}

/* ---------- card detail ---------- */
function fieldRow(label, value, isLink) {
  if (!value) return '<div class="field"><div class="fl">' + esc(label) + '</div><div class="fv notset">Not set yet</div></div>';
  var v = isLink && /^https?:\/\//i.test(String(value)) ? '<a href="' + esc(value) + '" target="_blank" rel="noopener">' + esc(value) + "</a>" : esc(value);
  return '<div class="field"><div class="fl">' + esc(label) + '</div><div class="fv">' + v + "</div></div>";
}
function openDetail(i) {
  var list = sectionCards(curSection.id);
  curIndex = i; curCard = list[i];
  if(!curCard){closeOv("detailOverlay");return;}
  var c = curCard, parsed = parseExtras(c.notes);
  el("detailBackName").textContent = curSection.label;
  el("detailTitle").textContent = c.title || curSection.label;
  el("detailMeta").textContent = "Card " + (i + 1) + " of " + list.length + " · Collection: " + (curSection.label === "Poses" ? "Fashion poses" : curSection.label);
  el("detailFrames").innerHTML = c.image_url
    ? '<div class="frame"><button type="button" id="detailPhotoBtn" aria-label="View this card\'s photo full screen"><img src="' + esc(c.image_url) + '" alt="Photo for this ' + esc(curSection.label) + ' card"></button><div class="cap">Cover</div></div>'
    : "";
  if (c.video_url) el("detailFrames").innerHTML += '<div class="frame"><video src="' + esc(c.video_url) + '" controls playsinline preload="metadata"></video><div class="cap">Video</div></div>';
  var pb = el("detailPhotoBtn"); if (pb) {pb.addEventListener("click", function () { viewPhoto(c.image_url); });if(isAdmin){var fit=document.createElement("button");fit.type="button";fit.className="btn ghost";fit.dataset.buildOnly="";fit.textContent="Adjust image fit";fit.onclick=function(){adjustImageFit(c,false);};pb.parentElement.appendChild(fit);}}
  el("flipCount").textContent = (i + 1) + " of " + list.length;
  el("flipPrev").disabled = i <= 0;
  el("flipNext").disabled = i >= list.length - 1;
  var html = fieldRow("Primary group", c.primary_group);
  html += fieldRow("Creative tags", (c.creative_tags || []).filter(function(t){return !t.startsWith("__group_cover:")&&!t.startsWith("__image_fit:");}).join(", "));
  html += fieldRow("Status", c.status);
  html += fieldRow("What it is for", c.intended_use);
  html += fieldRow("Vibe", c.vibe);
  html += fieldRow("Priority", c.priority);
  html += fieldRow("Outfit / look", parsed.extras.outfit);
  html += fieldRow("Pose", parsed.extras.pose);
  html += fieldRow("Hair", parsed.extras.hair);
  html += fieldRow("Face / makeup", parsed.extras.face);
  html += fieldRow("Nails", parsed.extras.nails);
  html += fieldRow("Set / atmosphere", parsed.extras.set);
  html += fieldRow("Notes", parsed.notes);
  html += fieldRow("Pin", c.pin_url, true);
  var linked = isAdmin && shootProductCatalog.find(function(p){return p.id===c.product_id;});
  if(linked){html+=fieldRow("Linked product",linked.name);if(/^https?:\/\//i.test(linked.product_url||""))html+=fieldRow("Shop product",linked.product_url,true);}
  el("detailFields").innerHTML = html;
  var linkedProjects=creativeProjects.filter(function(p){return projectReferences.some(function(r){return r.project_id===p.id&&r.card_id===c.id;});});if(linkedProjects.length)el("detailFields").insertAdjacentHTML("beforeend",fieldRow("Projects",linkedProjects.map(function(p){return p.title;}).join(", ")));universalMenu(el("detailFields"),[["Link to project",function(){linkReference(c);}]]);
  openOv("detailOverlay");
}
el("flipPrev").addEventListener("click", function () { if (curIndex > 0) openDetail(curIndex - 1); });
el("flipNext").addEventListener("click", function () { if (curIndex < sectionCards(curSection.id).length - 1) openDetail(curIndex + 1); });

/* ---------- card add / edit / delete / add-to-shoot ---------- */
var draftKey=null, nextEditor=null, currentEditor=null;
function draftFiles(mode,key,value){return new Promise(function(resolve,reject){if(!window.indexedDB){reject(Error("Local file storage unavailable"));return;}var req=indexedDB.open("habitat-local-drafts",1);req.onupgradeneeded=function(){req.result.createObjectStore("files");};req.onerror=function(){reject(req.error);};req.onsuccess=function(){var d=req.result;var tx=d.transaction("files",mode==="get"?"readonly":"readwrite");var store=tx.objectStore("files");var op=mode==="get"?store.get(key):mode==="delete"?store.delete(key):store.put(value,key);tx.oncomplete=function(){d.close();resolve(op.result);};tx.onerror=function(){d.close();reject(tx.error);};};});}
function storeAttachments(form,key){var files={};Array.from(form.elements).forEach(function(f){if(f.type==="file"&&f.name&&f.files.length)files[f.name]=Array.from(f.files);});draftFiles("put",key,files).catch(function(){showError("Attachments could not be stored locally; reselect them after refreshing.");});}
function recoverAttachments(form,key){return draftFiles("get",key).then(function(files){if(!files||draftKey!==key||!form.isConnected)return;form._recoveredFiles=files;Object.keys(files).forEach(function(name){var f=form.elements[name];if(!f||f.files.length)return;try{var dt=new DataTransfer();files[name].forEach(function(file){dt.items.add(file);});f.files=dt.files;}catch(_){} });if(form._updateCoverPreview)form._updateCoverPreview();}).catch(function(){showError("Draft attachments could not be recovered.");});}
function setupCoverPreview(form){var f=form.elements.cover,u=form.elements.image_url;if(!f||!u)return;var img=document.createElement("img");img.style.cssText="display:block;max-width:100%;max-height:240px;object-fit:contain;margin:8px 0";var note=document.createElement("p");note.className="hint";f.before(img,note);var objectUrl;form._updateCoverPreview=function(){if(objectUrl)URL.revokeObjectURL(objectUrl);var file=f.files[0]||(form._recoveredFiles&&form._recoveredFiles.cover||[])[0];objectUrl=file?URL.createObjectURL(file):null;var src=objectUrl||u.value;img.hidden=!src;if(src)img.src=src;note.textContent=file?"Draft image attached: "+file.name:src?"Existing image retained":"No image attached";};f.addEventListener("change",function(){if(form._recoveredFiles)delete form._recoveredFiles.cover;form._updateCoverPreview();});u.addEventListener("input",form._updateCoverPreview);form._updateCoverPreview();}

function saveDraft(){if(!user||!draftKey||el("formOverlay").hidden)return;try{var values={};Array.from(el("formBody").elements).forEach(function(f){if(f.name&&f.type!=="file"&&f.type!=="submit"&&f.type!=="button"&&f.type!=="password")values[f.name]={value:f.value,checked:f.checked};});localStorage.setItem(draftKey,JSON.stringify(values));}catch(_){}}
function restoreEditor(ref){var a=ref.args||[],id=a[0],extra=a[1];function find(list,key){return list.find(function(x){return x.id===key;});}function optional(list,key,fn){var x=find(list,key);if(key==null||x)fn(x||null);}switch(ref.kind){case "shoot":optional(shoots,id,openShootForm);break;case "frame":var s=find(shoots,id);if(s)openFrameForm(s);break;case "item":optional(equipment,id,function(x){openItemForm(extra,x);});break;case "product":optional(products,id,function(x){openProductForm(x,extra);});break;case "idea":optional(ideas,id,function(x){var p=find(products,extra);if(!extra||p)openIdeaForm(x,p||null);});break;case "brand":optional(brands,id,openBrandForm);break;case "show":optional(castings,id,openShowForm);break;case "profile":var p=find(castingProfiles,id);if(p)openProfileForm(p);break;case "castingCred":var cr=find(castingCreds,id);if(cr)openCredentialForm(cr);break;case "resource":optional(resources,id,openResourceForm);break;case "press":optional(pressItems,id,openPressForm);break;case "credPage":var pg=credentialPages.find(function(x){return x.person===id;});if(pg)openCredPageForm(pg);break;case "addCard":if(curSection&&curSection.id===id)el("addCardBtn").click();break;case "editCard":if(curCard&&curCard.id===id)el("editCardBtn").click();break;case "addToShoot":if(curCard&&curCard.id===id)el("addToShootBtn").click();break;}}
function formFingerprint(form){return JSON.stringify(Array.from(form.elements).filter(function(f){return f.name&&f.type!=="password"&&f.type!=="submit"&&f.type!=="button";}).map(function(f){return [f.name,f.type==="file"?Array.from(f.files||[]).map(function(x){return [x.name,x.size,x.lastModified];}):f.value,!!f.checked];}));}
function editorHasChanges(){var f=el("formBody");return !el("formOverlay").hidden&&!!f&&(!!f._draftDirty||formFingerprint(f)!==f._draftBaseline);}
function requestEditorExit(afterExit){
 var form=el("formBody");if(!form||el("formOverlay").hidden)return;
 if(!editorHasChanges()){closeOv("formOverlay");rememberPage();if(afterExit)afterExit();return;}
 if(el("draftExitPrompt"))return;
 var d=document.createElement("div");d.id="draftExitPrompt";d.setAttribute("role","alertdialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","draftExitTitle");
 d.style.cssText="position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#f6efe3d9;padding:20px;";
 d.innerHTML='<div style="background:#faf6ed;color:#000;border:1px solid #b49a63;border-radius:12px;padding:22px;width:100%;max-width:380px;box-sizing:border-box"><h3 id="draftExitTitle">Unsaved changes</h3><p>Would you like to keep your draft before leaving?</p><div style="display:grid;gap:8px"><button type="button" class="btn" data-choice="keep">Keep draft</button><button type="button" class="btn ghost" data-choice="discard">Discard changes</button><button type="button" class="btn ghost" data-choice="continue">Continue editing</button></div></div>';
 if(form._privateMode){d.querySelector("[data-choice=keep]").remove();d.querySelector("p").textContent="Private drafts are not stored on this device. Discard changes or continue editing.";}
 document.body.appendChild(d);
 d.querySelectorAll("[data-choice]").forEach(function(b){b.addEventListener("click",function(){var choice=b.dataset.choice;d.remove();if(choice!=="continue"){closeOv("formOverlay",choice==="keep");rememberPage();if(afterExit)afterExit();}});});
 d.querySelector('[data-choice="continue"]').focus();
}
document.addEventListener("click",function(e){var b=e.target.closest("[data-close-form], [data-close='formOverlay']");if(!b||el("formOverlay").hidden)return;e.preventDefault();e.stopImmediatePropagation();requestEditorExit();},true);

function openForm(title, innerHtml, privateMode) {
  currentEditor=nextEditor;nextEditor=null;
  el("formTitle").textContent = title;
  /* swap in a fresh form node so old submit listeners do not pile up */
  var oldForm = el("formBody");
  var form = oldForm.cloneNode(false);
  oldForm.replaceWith(form);
  form.innerHTML = innerHtml;
  form.noValidate=true;
  form.querySelectorAll("button[type=submit]").forEach(function(b){b.type="button";b.dataset.editorSave="1";b.addEventListener("click",function(e){e.preventDefault();if(form._saving)return;if(!form.checkValidity()){var invalid=form.querySelector(":invalid");if(invalid){invalid.scrollIntoView({block:"center"});invalid.focus();}form.reportValidity();showError("Please check "+(invalid&&(invalid.name||invalid.getAttribute("placeholder"))||"the highlighted field")+" before saving.");return;}form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});});
  form._privateMode=!!privateMode;
  form._draftBaseline=formFingerprint(form);
  if(!privateMode){
  var signature=0;for(var j=0;j<innerHtml.length;j++)signature=(Math.imul(31,signature)+innerHtml.charCodeAt(j))|0;
  draftKey="habitat-draft:"+(user?user.id:"")+":"+activeTab()+":"+title+":"+(currentEditor?JSON.stringify(currentEditor):signature);
  try{var draft=JSON.parse(localStorage.getItem(draftKey)||sessionStorage.getItem(draftKey)||"null");if(draft){form._draftDirty=true;Array.from(form.elements).forEach(function(f){var d=draft[f.name];if(d&&f.type!=="file"){if(f.type==="checkbox"||f.type==="radio")f.checked=d.checked;else f.value=d.value;}});}}catch(_){}
  form.addEventListener("input",function(){form._draftDirty=true;saveDraft();});form.addEventListener("change",function(e){form._draftDirty=true;saveDraft();if(e.target.type==="file")storeAttachments(form,draftKey);});setupCoverPreview(form);form._attachmentRecovery=recoverAttachments(form,draftKey);
  }else{draftKey=null;form.addEventListener("input",function(e){if(e.target.name)form._draftDirty=true;});}

  var overlay = el("formOverlay");
  document.body.appendChild(overlay);
  overlay.style.zIndex = "1000";
  openOv("formOverlay");
  return form;
}
function formVal(form, name) { var f = form.elements[name]; return f ? f.value.trim() : ""; }
async function uploadMedia(file) {
  if (!file) return null;
  var name = Date.now() + "-" + file.name.replace(/[^A-Za-z0-9._-]/g, "_");
  var res = await db.storage.from("covers").upload(name, file, { upsert: false });
  if (res.error) throw new Error(res.error.message);
  return db.storage.from("covers").getPublicUrl(name).data.publicUrl;
}
function cardFormHtml(c) {
  var p = c ? parseExtras(c.notes) : { notes: "", extras: {} };
  var opts = sections.map(function (s) { return '<option value="' + s.id + '"' + (c && c.section_id === s.id ? " selected" : "") + ">" + esc(s.label) + "</option>"; }).join("");
  return '' +
    '<label>Title</label><input name="title" value="' + esc(c ? c.title : "") + '" />' +
    '<label>Section</label><select name="section_id">' + opts + "</select>" +
    '<label>Group</label><input name="primary_group" list="cardGroupOptions" value="' + esc(c ? c.primary_group : (curCollectionGroup==="Ungrouped"?"":curCollectionGroup||"")) + '" placeholder="Choose or type a group" /><datalist id="cardGroupOptions">' + Array.from(new Set(cards.map(function(x){return x.primary_group;}).filter(Boolean))).sort().map(function(v){return '<option value="'+esc(v)+'"></option>';}).join("") + '</datalist>' +
    '<label>Creative tags</label><input name="creative_tags" value="'+esc(c?(c.creative_tags||[]).filter(function(t){return !t.startsWith("__");}).join(", "):"")+'" placeholder="Vintage, Cinematic, Dramatic" />' +
    '<label>Image URL</label><input name="image_url" value="' + esc(c ? c.image_url : "") + '" placeholder="https://…" />' +
    '<label>Cover upload</label><input type="file" name="cover" accept="image/*" /><p class="hint">Uploads to the covers bucket and replaces the image above.</p>' +
    '<label>Video upload</label><input type="file" name="video" accept="video/*" /><p class="hint">Optional. A short clip that plays on this card.</p>' +
    (c && c.video_url ? '<p class="hint">Video attached. <label style="display:inline"><input type="checkbox" name="remove_video" style="width:auto"> Remove video</label></p>' : '') +
    '<label>Intended use</label><input name="intended_use" value="' + esc(c ? c.intended_use : "") + '" />' +
    '<label>Status</label><select name="status">' + ["idea", "shot", "posted"].map(function (v) { return '<option value="' + v + '"' + (c && c.status === v ? " selected" : "") + ">" + v + "</option>"; }).join("") + "</select>" +
    '<label>Priority</label><input name="priority" value="' + esc(c ? c.priority : "") + '" />' +
    '<label>Vibe</label><input name="vibe" value="' + esc(c ? c.vibe : "") + '" />' +
    '<label>Outfit / look</label><input name="outfit" value="' + esc(p.extras.outfit || "") + '" />' +
    '<label>Pose</label><input name="pose" value="' + esc(p.extras.pose || "") + '" />' +
    '<label>Hair</label><input name="hair" value="' + esc(p.extras.hair || "") + '" />' +
    '<label>Face / makeup</label><input name="face" value="' + esc(p.extras.face || "") + '" />' +
    '<label>Nails</label><input name="nails" value="' + esc(p.extras.nails || "") + '" />' +
    '<label>Set / atmosphere</label><input name="set" value="' + esc(p.extras.set || "") + '" />' +
    '<label>Notes</label><textarea name="notes">' + esc(p.notes) + "</textarea>" +
    '<label>Linked product</label><select name="product_id"><option value="">No linked product</option>' + shootProductCatalog.map(function(x){return '<option value="'+esc(x.id)+'"'+(c&&c.product_id===x.id?' selected':'')+'>'+esc(x.name)+' · '+esc(x.shop||'')+'</option>';}).join('') + (c&&c.product_id&&!shootProductCatalog.some(function(x){return x.id===c.product_id;})?'<option selected value="'+esc(c.product_id)+'">Existing linked product</option>':'') + '</select>' +
    '<label>Pin URL</label><input name="pin_url" value="' + esc(c ? c.pin_url : "") + '" placeholder="https://…" />' +
    '<div class="btnrow"><button class="btn" type="submit">Save card</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>';
}
async function saveCard(form, existing) {
  if(form._saving)return;form._saving=true;var submit=form.querySelector("[data-editor-save], [type=submit]");var oldLabel=submit&&submit.textContent;if(submit){submit.disabled=true;submit.textContent="Saving…";}showError("");try {
  await form._attachmentRecovery;
  var file = (form.elements["cover"] && form.elements["cover"].files[0]) || (form._recoveredFiles&&form._recoveredFiles.cover||[])[0];
  var imageUrl = formVal(form, "image_url") || (existing && existing.image_url) || "";
  if (file) { try { imageUrl = await uploadMedia(file); } catch (e) { showError("Cover upload failed: " + e.message); return; } }
  var vfile = form.elements["video"] && form.elements["video"].files[0];
  var videoUrl = existing ? (existing.video_url || null) : null;
  if (form.elements["remove_video"] && form.elements["remove_video"].checked) videoUrl = null;
  if (vfile) { try { videoUrl = await uploadMedia(vfile); } catch (e) { showError("Video upload failed: " + e.message); return; } }
  var payload = {
    title: formVal(form, "title"),
    section_id: formVal(form, "section_id"),
    primary_group: formVal(form,"primary_group") || null,
    image_url: imageUrl || "",
    video_url: videoUrl,
    intended_use: formVal(form, "intended_use") || null,
    status: formVal(form, "status") || "idea",
    priority: formVal(form, "priority") || null,
    vibe: formVal(form, "vibe") || "Unsorted",
    product_id: formVal(form,"product_id") || null,
    pin_url: formVal(form, "pin_url") || null,
    notes: packExtras(formVal(form, "notes"), {
      outfit: formVal(form, "outfit"), hair: formVal(form, "hair"), face: formVal(form, "face"),
      nails: formVal(form, "nails"), pose: formVal(form, "pose"), set: formVal(form, "set")
    }) || null
  };
  var changedGroup=existing&&(existing.primary_group!==payload.primary_group||existing.section_id!==payload.section_id);var internal=(existing&&existing.creative_tags||[]).filter(function(t){return t.startsWith("__")&&(!changedGroup||!t.startsWith("__group_cover:"));});var visible=Array.from(new Set(formVal(form,"creative_tags").split(",").map(function(t){return t.trim();}).filter(function(t){return t&&!t.startsWith("__");})));payload.creative_tags=internal.concat(visible);
  var res = existing
    ? await db.from("cards").update(payload).eq("id", existing.id).select("id").single()
    : await db.from("cards").insert(Object.assign(payload, { sort_order: cards.length + 1 })).select("id").single();
  if (res.error) { showError("Could not save card: " + res.error.message); return; }
  closeOv("formOverlay");
  await loadAll();
  if (existing) { var s = sections.find(function (x) { return x.id === payload.section_id; }); if (s) { openCollection(s,payload.primary_group||"Ungrouped"); openDetail(sectionCards(s.id).findIndex(function (x) { return x.id === existing.id; })); } }
  } catch(e){showError("Could not save card: "+(e.message||String(e)));} finally {form._saving=false;if(submit){submit.disabled=false;submit.textContent=oldLabel;}}
}
el("addCardBtn").addEventListener("click", function () {
  if(!isAdmin)return;
  nextEditor={kind:"addCard",args:[curSection&&curSection.id]};
  var form = openForm("Add a card", cardFormHtml(null));
  if(curSection&&form.elements.section_id){form.elements.section_id.value=curSection.id;form._draftBaseline=formFingerprint(form);}
  form.addEventListener("submit", function (e) { e.preventDefault(); saveCard(form, null); });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
});
el("editCardBtn").addEventListener("click", function () {
  if (!isAdmin || !curCard) return;
  nextEditor={kind:"editCard",args:[curCard&&curCard.id]};
  var form = openForm("Edit card", cardFormHtml(curCard));
  form.addEventListener("submit", function (e) { e.preventDefault(); saveCard(form, curCard); });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
});
el("deleteCardBtn").addEventListener("click", async function () {
  if (!isAdmin || !curCard || !confirm("Delete this card?")) return;
  var res = await db.from("cards").delete().eq("id", curCard.id);
  if (res.error) { showError("Could not delete card: " + res.error.message); return; }
  closeOv("detailOverlay"); curCard = null; await loadAll();
});
el("addToShootBtn").addEventListener("click", function () {
  if (!curCard || !shoots.length) { showError(shoots.length ? "" : "No shoots yet — add a shoot on the Call Sheets tab first."); return; }
  var opts = shoots.map(function (s) { return '<option value="' + s.id + '">' + esc(s.title) + "</option>"; }).join("");
  nextEditor={kind:"addToShoot",args:[curCard&&curCard.id]};
  var form = openForm("Add to shoot",
    '<label>Shoot</label><select name="shoot_id">' + opts + "</select>" +
    '<label>Look name</label><input name="look_name" value="' + esc(curCard.title || "") + '" />' +
    '<label>Notes</label><textarea name="notes"></textarea>' +
    '<div class="btnrow"><button class="btn" type="submit">Add to shoot</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var sid = formVal(form, "shoot_id");
    var order = frames.filter(function (f) { return f.shoot_id === sid; }).length + 1;
    var res = await db.from("shoot_frames").insert({
      shoot_id: sid, look_name: formVal(form, "look_name") || null,
      look_order: order, notes: formVal(form, "notes") || null, shot: false, posted: false, checklist: []
    });
    if (res.error) { showError("Could not add to shoot: " + res.error.message); return; }
    closeOv("formOverlay"); await loadAll();
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
});


/* Existing project records connect planning, production, and deliverables. */
function projectOptionRows(rows,value,label){return rows.map(function(r){return '<option value="'+esc(r.id)+'"'+(r.id===value?" selected":"")+'>'+esc(r[label||"title"])+'</option>';}).join("");}
function editCreativeProject(p){
 if(!isAdmin)return;
 var form=openForm(p?"Edit project":"New project",'<label>Project title</label><input name="title" required value="'+esc(p?p.title:"")+'"><label>Project type</label><select name="kind">'+["song","video","shoot","campaign"].map(function(k){return '<option'+(p&&p.kind===k?" selected":"")+'>'+k+'</option>';}).join("")+'</select><label>Stage</label><input name="stage" value="'+esc(p?p.stage:"idea")+'"><label>Lead</label><input name="lead" value="'+esc(p?p.lead:"Both")+'"><label>Target date</label><input type="date" name="target_date" value="'+esc(p?p.target_date:"")+'"><label>Call sheet</label><select name="shoot_id"><option value="">Not linked</option>'+projectOptionRows(shoots,p&&p.shoot_id)+'</select><label>Summary</label><textarea name="summary">'+esc(p?p.summary:"")+'</textarea><label>Notes</label><textarea name="notes">'+esc(p?p.notes:"")+'</textarea><label><input name="archived" type="checkbox"'+(p&&p.archived?" checked":"")+'> Archived</label><div class="btnrow"><button type="submit" class="btn">Save project</button><button type="button" class="btn ghost" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();if(form._saving||!isAdmin)return;form._saving=true;try{var payload={};["title","kind","stage","lead","target_date","shoot_id","summary","notes"].forEach(function(k){payload[k]=formVal(form,k)||null;});payload.stage=payload.stage||"idea";payload.lead=payload.lead||"Both";payload.archived=form.elements.archived.checked;
 var r=await (p?db.from("projects").update(payload).eq("id",p.id):db.from("projects").insert(payload)).select("id");if(r.error||!r.data.length)throw Error(r.error?r.error.message:"No project saved");closeOv("formOverlay");await loadAll();}catch(err){showError(err.message);}finally{form._saving=false;}};
}
async function linkReference(card){
 if(!isAdmin)return;var available=creativeProjects.filter(function(p){return !p.archived&&!projectReferences.some(function(r){return r.project_id===p.id&&r.card_id===card.id;});});
 if(!available.length){showError("No unlinked active projects. Create one in Productions first.");return;}
 var form=openForm("Link reference to project",'<label>Project</label><select name="project_id">'+projectOptionRows(available)+'</select><div class="btnrow"><button class="btn" type="submit">Link reference</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();if(!isAdmin||form._saving)return;form._saving=true;try{var r=await db.from("project_cards").upsert({project_id:formVal(form,"project_id"),card_id:card.id},{onConflict:"project_id,card_id",ignoreDuplicates:true});if(r.error)throw r.error;closeOv("formOverlay");await loadAll();if(curSection&&curCard&&curCard.id===card.id)openDetail(sectionCards(curSection.id).findIndex(function(c){return c.id===card.id;}));}catch(err){showError(err.message);}finally{form._saving=false;}};
}
async function unlinkCreative(table,keys,label,after){if(!isAdmin||!confirm("Remove this "+label+" link? The original record will remain."))return;try{var q=db.from(table).delete();Object.keys(keys).forEach(function(k){q=q.eq(k,keys[k]);});var r=await q;if(r.error)throw r.error;await loadAll();if(after)after();}catch(e){showError(e.message);}}

var PROJECT_SOURCE_TYPES={idea_id:{name:"Idea",relation:"ideas",tab:"ideabank"},music_item_id:{name:"Music",relation:"music_items",tab:"music"},brand_id:{name:"Brand",relation:"brands",tab:"brands"},product_id:{name:"Product",relation:"products",tab:"partnerships"}};
function projectSourceKey(link){return Object.keys(PROJECT_SOURCE_TYPES).find(function(k){return !!link[k];});}
function projectSourceLabel(link){var key=projectSourceKey(link),t=PROJECT_SOURCE_TYPES[key],r=t&&link[t.relation];return r&&(r.title||r.name)||"Linked record";}
function attachProjectSource(root,key,record,onRefresh){
 if(!record||!root)return;var linked=projectSources.filter(function(r){return r[key]===record.id;});
 if(linked.length){var names=linked.map(function(r){var p=creativeProjects.find(function(x){return x.id===r.project_id;});return p&&p.title;}).filter(Boolean);if(names.length)root.insertAdjacentHTML("beforeend",fieldRow("Projects",names.join(", ")));}
 if(!isAdmin)return;
 var actions=[["Link to project",function(){openProjectSourceForm(key,record,onRefresh);}]];
 linked.forEach(function(r){var p=creativeProjects.find(function(x){return x.id===r.project_id;});if(p)actions.push(["Unlink from "+p.title,function(){unlinkProjectSource(r,onRefresh);}]);});
 universalMenu(root,actions);
}
function openProjectSourceForm(key,record,after){
 if(!isAdmin||!PROJECT_SOURCE_TYPES[key])return;
 var available=creativeProjects.filter(function(p){return !p.archived&&!projectSources.some(function(x){return x.project_id===p.id&&x[key]===record.id;});});
 if(!available.length){showError("No unlinked active projects. Add a project in Productions first.");return;}
 var form=openForm("Link "+PROJECT_SOURCE_TYPES[key].name.toLowerCase()+" to project",'<label>Project</label><select name="project_id">'+projectOptionRows(available)+'</select><div class="btnrow"><button class="btn" type="submit">Link</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();if(!isAdmin||form._saving)return;form._saving=true;try{var payload={project_id:formVal(form,"project_id")};payload[key]=record.id;var r=await db.from("project_sources").insert(payload).select("id");if(r.error||!r.data.length)throw Error(r.error?r.error.message:"No link created");closeOv("formOverlay");await loadAll();if(after)after();}catch(err){showError(err.message);}finally{form._saving=false;}};
}
async function unlinkProjectSource(link,after){
 if(!isAdmin||!confirm("Unlink this record from the project? The original will remain."))return;
 try{var r=await db.from("project_sources").delete().eq("id",link.id).select("id");if(r.error||!r.data.length)throw Error(r.error?r.error.message:"No link removed");await loadAll();if(after)after();}catch(e){showError(e.message);}
}
function renderProjectSources(root,p){
 var rows=projectSources.filter(function(r){return r.project_id===p.id;});if(!rows.length)return;var section=document.createElement("details");var h=document.createElement("summary");h.textContent="Connected work · "+rows.length;section.appendChild(h);root.appendChild(section);
 rows.forEach(function(r){var key=projectSourceKey(r),t=PROJECT_SOURCE_TYPES[key],record=t&&r[t.relation];if(!record)return;var node=document.createElement("div");node.style.cssText="padding:10px 0;border-bottom:1px solid #b49a6355";node.innerHTML=fieldRow(t.name,projectSourceLabel(r));section.appendChild(node);
 addAdminAction(node,"Open "+t.name.toLowerCase(),async function(){var tab=el("tabbtn-"+t.tab);if(!tab||tab.hidden)return;tab.click();await loadAll();if(key==="brand_id")openBrandDetail(record.id);else if(key==="product_id")openProductDetail(record.id);else {var target=document.querySelector('[data-project-source-id="'+record.id+'"]');if(target)target.scrollIntoView({block:"center"});}});
 universalMenu(node,[["Unlink",function(){unlinkProjectSource(r);}]]);});
}

function renderCreativeProjects(){
 var host=el("creativeProjects");if(!host)return;var expanded=Array.from(host.querySelectorAll("details[data-project][open]")).map(function(n){return n.dataset.project;});host.innerHTML="";
 var toolbar=document.createElement("div");toolbar.className="toolbar";toolbar.innerHTML='<h3 class="font-display" style="margin:0">Projects</h3>';addAdminAction(toolbar,"+ New project",function(){editCreativeProject(null);});host.appendChild(toolbar);
 creativeProjects.forEach(function(p){var group=document.createElement("details");group.dataset.project=p.id;group.open=expanded.includes(p.id);group.style.cssText="border-bottom:1px solid #b49a6355;padding:12px 0";var summary=document.createElement("summary");summary.className="font-display";summary.style.cursor="pointer";summary.textContent=p.title+(p.archived?" · Archived":"");group.appendChild(summary);
 var body=document.createElement("div");body.style.padding="12px 0";body.innerHTML=fieldRow("Type",p.kind)+fieldRow("Stage",p.stage)+fieldRow("Lead",p.lead)+fieldRow("Target",p.target_date)+fieldRow("Summary",p.summary)+fieldRow("Notes",p.notes);group.appendChild(body);
 var shoot=shoots.find(function(s){return s.id===p.shoot_id;});if(shoot){var button=document.createElement("button");button.className="btn ghost";button.type="button";button.textContent="Open call sheet: "+shoot.title;button.onclick=function(){openShoot(shoot);};body.appendChild(button);}
 var refs=projectReferences.filter(function(r){return r.project_id===p.id;});var h=document.createElement("h4");h.textContent="Visual references · "+refs.length;body.appendChild(h);var grid=document.createElement("div");grid.className="grid2";refs.forEach(function(r){var c=r.cards;if(!c)return;var wrap=document.createElement("div");var btn=document.createElement("button");btn.type="button";btn.className="seccard";btn.innerHTML='<span class="ph"><img loading="lazy" src="'+esc(c.image_url)+'" alt=""></span><span class="foot"><span class="nm">'+esc(c.title||"Reference")+'</span></span>';btn.onclick=function(){viewPhoto(c.image_url);};wrap.appendChild(btn);universalMenu(wrap,[["Unlink reference",function(){unlinkCreative("project_cards",{project_id:p.id,card_id:r.card_id},"reference");}]]);grid.appendChild(wrap);});body.appendChild(grid);
 renderProjectSources(body,p);
 renderLinkedOpportunities(body,p);
 projectChildList(body,p,"sessions",projectSessions,"Sessions",[["kind","Type","text",true,["writing","recording","mix","master","rehearsal","other"]],["session_date","Date"],["start_time","Time"],["place","Place"],["people","People"],["notes","Notes","long"],["status","Status","text",true,["planned","done","cancelled"]]],{kind:"recording",status:"planned"});
 projectChildList(body,p,"versions",projectVersions,"Deliverables",[["label","Name","text",true],["kind","Type","text",true,["demo","mix","master","instrumental","stems","rough_cut","final_cut","cutdown","selects","cover","clip","other"]],["link","Link"],["notes","Notes","long"],["status","Status","text",true,["in_review","changes","approved"]]],{kind:"other",status:"in_review"});
 projectChildList(body,p,"posts",projectPosts,"Publishing",[["what","Description"],["post_date","Date","text",true],["platform","Platform"],["caption","Caption","long"],["link","Link"],["status","Status","text",true,["idea","drafted","approved","scheduled","posted"]]],{platform:"Instagram",status:"idea"});
 universalMenu(body,[["Edit project",function(){editCreativeProject(p);}],["Delete project",function(){deleteRecord("projects",p,"project and associated workflow records");}]]);host.appendChild(group);});
}
function projectChildList(root,p,table,records,label,fields,defaults){
 var block=document.createElement("details");block.style.cssText="margin:12px 0";var title=document.createElement("summary");var rows=records.filter(function(r){return r.project_id===p.id;});title.textContent=label+" · "+rows.length;block.appendChild(title);root.appendChild(block);
 rows.forEach(function(r){var node=document.createElement("div");node.className="typecard";node.style.padding="10px";node.innerHTML=fields.map(function(f){return fieldRow(f[1],r[f[0]],f[0]==="link");}).join("");block.appendChild(node);universalMenu(node,[["Edit",function(){adminFields(table,r,fields,{},null);}],["Delete",function(){deleteRecord(table,r,label.toLowerCase()+" entry");}]]);});
 addAdminAction(block,"+ Add "+label.toLowerCase()+" entry",function(){adminFields(table,null,fields,Object.assign({project_id:p.id},defaults),null);});
}
function renderShootConnections(shoot){
 var root=el("shootBody"),block=document.createElement("div");block.style.cssText="margin-top:20px;padding:12px;border-top:1px solid #b49a6355";var projects=creativeProjects.filter(function(p){return p.shoot_id===shoot.id;});if(projects.length)block.innerHTML=fieldRow("Linked projects",projects.map(function(p){return p.title;}).join(", "));
 if(activeTab()!=="callsheets"){root.appendChild(block);return;}
 var h=document.createElement("h3");h.className="font-display";h.textContent="Equipment";block.appendChild(h);
 shootGear.filter(function(g){return g.shoot_id===shoot.id;}).forEach(function(g){var item=equipment.find(function(e){return e.id===g.equipment_id;});if(!item)return;var d=document.createElement("div");d.textContent=item.name;universalMenu(d,[["Unlink equipment",function(){unlinkCreative("shoot_gear",{shoot_id:shoot.id,equipment_id:item.id},"equipment",function(){openShoot(shoot);});}]]);block.appendChild(d);});
 addAdminAction(block,"+ Link equipment",function(){var available=equipment.filter(function(e){return !shootGear.some(function(g){return g.shoot_id===shoot.id&&g.equipment_id===e.id;});});if(!available.length){showError("All equipment is already linked.");return;}var form=openForm("Link equipment",'<label>Equipment</label><select name="equipment_id">'+projectOptionRows(available,null,"name")+'</select><div class="btnrow"><button class="btn" type="submit">Link</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};form.onsubmit=async function(e){e.preventDefault();if(!isAdmin||form._saving)return;form._saving=true;try{var r=await db.from("shoot_gear").upsert({shoot_id:shoot.id,equipment_id:formVal(form,"equipment_id")},{onConflict:"shoot_id,equipment_id",ignoreDuplicates:true});if(r.error)throw r.error;closeOv("formOverlay");await loadAll();openShoot(shoot);}catch(err){showError(err.message);}finally{form._saving=false;}};});root.appendChild(block);
}

/* ---------- call sheets: calendar + tray ---------- */
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function shootDate(s) { return s.shoot_date ? new Date(s.shoot_date + "T12:00:00") : null; }
function fmtDate(d) { return d ? MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() : "No date set yet"; }
/* Headshots details (shoots.details) drive the tray card, the calendar
   sub-line and the day-panel text too — all verbatim from the export. */
function headshotsShoot() { return shoots.find(function (s) { return s.is_headshots; }) || null; }
function headshotsDetails() { var s = headshotsShoot(); return s && s.details ? s.details : null; }
function renderCal() {
  var hd = headshotsDetails();
  if (hd && hd.calendar && hd.calendar.section_sub) el("calSub").textContent = hd.calendar.section_sub;
  if (hd && hd.calendar && hd.calendar.tray_pill) el("trayPill").textContent = hd.calendar.tray_pill;
  el("calMonth").textContent = MONTHS[calCursor.getMonth()] + " " + calCursor.getFullYear();
  var y = calCursor.getFullYear(), m = calCursor.getMonth();
  var first = new Date(y, m, 1);
  var start = new Date(y, m, 1 - first.getDay());
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var html = "";
  for (var i = 0; i < 42; i++) {
    var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    var has = shoots.some(function (s) { var sd = shootDate(s); return sd && sameDay(sd, d); });
    var cls = "day" + (d.getMonth() !== m ? " out" : "") + (sameDay(d, today) ? " today" : "") + (sameDay(d, selDay) ? " sel" : "");
    html += '<button type="button" class="' + cls + '" data-day="' + d.toISOString() + '" aria-label="' + MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + '">' + d.getDate() + (has ? '<span class="dot"></span>' : "") + "</button>";
  }
  el("calDays").innerHTML = html;
  el("calDays").querySelectorAll(".day").forEach(function (b) {
    b.addEventListener("click", function () {
      selDay = new Date(b.getAttribute("data-day"));
      if (selDay.getMonth() !== calCursor.getMonth()) calCursor = new Date(selDay.getFullYear(), selDay.getMonth(), 1);
      renderCal();
    });
  });
  var dayShoots = shoots.filter(function (s) { var sd = shootDate(s); return sd && sameDay(sd, selDay); });
  el("selDayLabel").textContent = MONTHS[selDay.getMonth()] + " " + selDay.getDate() + ", " + selDay.getFullYear();
  var body = el("selDayBody");
  if(typeof renderProductionGoogle==="function")renderProductionGoogle();
  if (!dayShoots.length) {
    var hd = headshotsDetails();
    var hs = headshotsShoot();
    body.textContent = (hd && hd.calendar && hs && !hs.shoot_date && hd.calendar.day_panel_no_shoot)
      ? hd.calendar.day_panel_no_shoot
      : (hd && hd.calendar && hd.calendar.day_panel_default) || "No shoot on this day.";
    return;
  }
  body.innerHTML = "";
  dayShoots.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "linkbtn"; b.style.margin = "4px 6px 0 0";
    b.textContent = s.title + (s.call_time ? " · " + s.call_time : "");
    b.addEventListener("click", function () { openShoot(s); });
    var wrap=document.createElement("div");wrap.appendChild(b);universalMenu(wrap,[["Edit production",function(){openShootForm(s);}],["Delete",function(){deleteRecord("shoots",s,"shoots item");}]] );body.appendChild(wrap);
  });
}
el("calPrev").addEventListener("click", function () { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1); renderCal(); });
el("calNext").addEventListener("click", function () { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1); renderCal(); });
el("calToday").addEventListener("click", function () { selDay = new Date(); selDay.setHours(0, 0, 0, 0); calCursor = new Date(selDay.getFullYear(), selDay.getMonth(), 1); renderCal(); });

function renderTray() {
  var tray = shoots.filter(function (s) { return !s.shoot_date; });
  var g = el("trayGrid"); g.innerHTML = "";
  tray.forEach(function (s) {
    var fl = frames.filter(function (f) { return f.shoot_id === s.id; });
    var card = (s.is_headshots && s.details && s.details.card) ? s.details.card : null;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "shootcard" + (s.is_headshots ? " dark" : "");
    btn.setAttribute("aria-label", "Open call sheet for " + s.title);
    btn.innerHTML = '<span class="tag">' + esc(card ? card.tag : (s.is_headshots ? "Up next" : (s.status || "Planning"))) + "</span>" +
      '<span class="t font-display">' + esc(card ? card.title : s.title) + "</span>" +
      '<span class="fc">' + esc(card ? card.meta : (fl.length + " frame" + (fl.length === 1 ? "" : "s") + " · " + (s.status || "Planning"))) + "</span>" +
      '<span class="openrow"><span class="disc" aria-hidden="true">&rarr;</span> ' + esc(card ? card.cta : "Open the call sheet") + "</span>";
    btn.addEventListener("click", function () { openShoot(s); });
    var wrap=document.createElement("div");wrap.appendChild(btn);universalMenu(wrap,[["Edit production",function(){openShootForm(s);}],["Delete",function(){deleteRecord("shoots",s,"shoots item");}]] );g.appendChild(wrap);
  });
  if (!tray.length) g.innerHTML = '<p class="muted">Every shoot has a date.</p>';
}

/* ---------- shoot detail ---------- */
function shootFrames(id) { return frames.filter(function (f) { return f.shoot_id === id; }).sort(function (a, b) { return (a.look_order || 0) - (b.look_order || 0); }); }
function markBtn(frame, field, label) {
  var on = !!frame[field];
  return '<button type="button" class="markbtn admin-only' + (on ? " on" : "") + '" data-frame="' + frame.id + '" data-field="' + field + '">' + (on ? "✓ " : "") + label + "</button>";
}
async function toggleFrame(frameId, field, value) {
  var res = await db.from("shoot_frames").update({ [field]: value }).eq("id", frameId);
  if (res.error) showError("Could not update: " + res.error.message);
  else await loadAll();
}
function bindMarkButtons(root) {
  root.querySelectorAll(".markbtn").forEach(function (b) {
    b.addEventListener("click", async function () {
      var f = frames.find(function (x) { return x.id === b.getAttribute("data-frame"); });
      if (!f) return;
      await toggleFrame(f.id, b.getAttribute("data-field"), !f[b.getAttribute("data-field")]);
      if (curShoot) openShoot(curShoot); /* re-render the open sheet */
    });
  });
}
function checklistHtml(frame) {
  var list = Array.isArray(frame.checklist) ? frame.checklist : [];
  if (!list.length) return "";
  return '<ul class="checklist">' + list.map(function (item, i) {
    var text = typeof item === "string" ? item : item.text;
    var done = typeof item === "object" && !!item.done;
    return '<li class="' + (done ? "done" : "") + '">' +
      '<input type="checkbox" data-frame="' + frame.id + '" data-idx="' + i + '"' + (done ? " checked" : "") + (isAdmin ? "" : " disabled") + ' />' +
      "<span>" + esc(text) + "</span></li>";
  }).join("") + "</ul>";
}
function bindChecklist(root) {
  root.querySelectorAll(".checklist input").forEach(function (box) {
    box.addEventListener("change", async function () {
      var f = frames.find(function (x) { return x.id === box.getAttribute("data-frame"); });
      if (!f) return;
      var list = (Array.isArray(f.checklist) ? f.checklist : []).map(function (item, i) {
        if (i !== Number(box.getAttribute("data-idx"))) return item;
        return typeof item === "string" ? { text: item, done: box.checked } : Object.assign({}, item, { done: box.checked });
      });
      var res = await db.from("shoot_frames").update({ checklist: list }).eq("id", f.id);
      if (res.error) showError("Could not update checklist: " + res.error.message);
      else await loadAll();
    });
  });
}
async function moveFrame(frame, dir) {
  var list = shootFrames(frame.shoot_id);
  var i = list.findIndex(function (f) { return f.id === frame.id; });
  var j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  var a = list[i], b = list[j];
  await db.from("shoot_frames").update({ look_order: b.look_order }).eq("id", a.id);
  await db.from("shoot_frames").update({ look_order: a.look_order }).eq("id", b.id);
  await loadAll();
  if (curShoot) openShoot(curShoot);
}

function openShoot(s) {
  curShoot = shoots.find(function (x) { return x.id === s.id; }) || s;
  if (curShoot.is_headshots) renderHeadshots(curShoot);
  else renderGenericShoot(curShoot);
  renderShootConnections(curShoot);
  openOv("shootOverlay");
}

/* Generic shoot sheet */
function renderGenericShoot(s) {
  var body = el("shootBody");
  body.className = "";
  var fl = shootFrames(s.id);
  var html = '<h2 class="ovtitle font-display">' + esc(s.title) + "</h2>" +
    '<div class="goldrule"></div>' +
    '<p class="ovsub">' + esc(fmtDate(shootDate(s))) +
    (s.call_time ? " · Call " + esc(s.call_time) : "") +
    (s.location ? " · " + esc(s.location) : "") +
    " · " + esc(s.status || "Planning") + "</p>" +
    (s.notes ? '<p style="white-space:pre-wrap">' + esc(s.notes) + "</p>" : "") +
    (s.team_notes ? '<p class="muted" style="white-space:pre-wrap">Team: ' + esc(s.team_notes) + "</p>" : "") +
    '<div class="btnrow admin-only" style="margin-bottom:16px">' +
    '<button type="button" class="btn small" id="shootEditBtn">Edit call sheet</button>' +
    '<button type="button" class="btn small ghost" id="shootAddFrameBtn">+ Add a look</button>' +
    '<button type="button" class="btn small danger" id="shootDeleteBtn">Delete shoot</button></div>' +
    '<h3 class="secttl font-display" style="margin-top:8px">Shot list</h3>';
  if (!fl.length) html += '<p class="muted">No looks yet.</p>';
  fl.forEach(function (f, i) {
    html += '<div class="framerow"><span class="num">' + String(i + 1).padStart(2, "0") + '</span><div class="body"><b>' + esc(f.look_name || "Look " + (i + 1)) + "</b>" +
      (f.notes ? "<p>" + esc(f.notes) + "</p>" : "") + checklistHtml(f) + '</div><div class="acts">' +
      markBtn(f, "shot", "Shot") + markBtn(f, "posted", "Posted") +
      '<button type="button" class="markbtn admin-only" data-move="' + f.id + '" data-dir="-1" ' + (i === 0 ? "disabled" : "") + ">↑ Up</button>" +
      '<button type="button" class="markbtn admin-only" data-move="' + f.id + '" data-dir="1" ' + (i === fl.length - 1 ? "disabled" : "") + ">↓ Down</button>" +
      "</div></div>";
  });
  body.innerHTML = html;
  body.querySelectorAll(".framerow").forEach(function(node,i){var f=fl[i];if(f)universalMenu(node,[["Edit look",function(){adminLook(s,f);}],["Delete look",function(){deleteRecord("shoot_frames",f,"look").then(function(){openShoot(s);});}]]);});
  bindMarkButtons(body); bindChecklist(body);
  body.querySelectorAll("[data-move]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = frames.find(function (x) { return x.id === b.getAttribute("data-move"); });
      if (f) moveFrame(f, Number(b.getAttribute("data-dir")));
    });
  });
  var eb = el("shootEditBtn"); if (eb) eb.addEventListener("click", function () { openShootForm(s); });
  var dbtn = el("shootDeleteBtn"); if (dbtn) dbtn.addEventListener("click", async function () {
    if (!confirm("Delete this shoot and its looks?")) return;
    var res = await db.from("shoots").delete().eq("id", s.id);
    if (res.error) { showError("Could not delete shoot: " + res.error.message); return; }
    closeOv("shootOverlay"); await loadAll();
  });
  var ab = el("shootAddFrameBtn"); if (ab) ab.addEventListener("click", function () { openFrameForm(s); });
}

/* Headshots sheet — rendered from shoots.details (the headshots.json
   object, verbatim) plus the shoot's own shoot_frames. The export has no
   framing/lighting diagram images (details.diagrams is empty), so there
   are no diagram graphics here: the framing and lighting guidance lives
   as checklist text in sections 01 (Camera) and 02 (Light). LOOKS/TAKE
   below are only a fallback if a shoot has no details yet. */
function renderHeadshots(s) {
  var body = el("shootBody");
  body.className = "hs";
  var d = s.details || {};
  var fl = shootFrames(s.id);
  /* Headline lives on the shoot row (arc); sub line lives on notes. */
  var headline = s.arc || d.headline || "Headshots";
  /* italicise "now" exactly as the reference book does */
  var headlineHtml = esc(headline).replace(" now, ", " <em>now</em>, ");
  var masthead = d.masthead || "JAYCIE J";
  var sub = s.notes || d.sub || "";
  var specs = Array.isArray(d.specs) && d.specs.length ? d.specs : [
    { a: "Back camera", b: "iPhone 15 Pro Max" }, { a: "4K", b: "Portrait mode off" },
    { a: "Eye level", b: "Tripod height" }, { a: "10 sec", b: "Timer \u00b7 Burst on" }
  ];
  var take = Array.isArray(d.take) && d.take.length ? d.take : TAKE;
  var sections = Array.isArray(d.sections) && d.sections.length ? d.sections : null;
  var detailLooks = Array.isArray(d.looks) ? d.looks : LOOKS;
  /* Looks come from the shoot's frames when they exist; the notes fall
     back to the details object, then to the frame's own notes. */
  var looks = fl.length ? fl.map(function (f, i) {
    var base = detailLooks.find(function (l) { return l.name.toLowerCase() === String(f.look_name || "").toLowerCase(); });
    return { frame: f, n: String(i + 1).padStart(2, "0"), name: f.look_name || (base ? base.name : "Look " + (i + 1)), notes: f.notes || (base ? base.notes : "") };
  }) : detailLooks.map(function (l) { return { frame: null, n: l.n, name: l.name, notes: l.notes }; });

  function checksHtml(items) {
    return '<ul class="checks">' + items.map(function (t) {
      return '<li><span class="dia"></span><span>' + esc(t) + "</span></li>";
    }).join("") + "</ul>";
  }
  function looksHtml() {
    return looks.map(function (l) {
      var takeHtml = take.map(function (t) { return '<li><span class="dia"></span><span>' + esc(t) + "</span></li>"; }).join("");
      var marks = l.frame
        ? '<div class="btnrow" style="margin:12px 0 0 48px">' + markBtn(l.frame, "shot", "Shot") + markBtn(l.frame, "posted", "Posted") + "</div>"
        : "";
      return '<div class="look"><div class="ln"><span class="num">' + l.n + '</span><span class="nm">' + esc(l.name) + "</span></div>" +
        '<p class="nt">' + esc(l.notes) + "</p>" +
        '<div class="take"><div class="tl">The take</div><ul class="checks">' + takeHtml + "</ul></div>" + marks + "</div>";
    }).join("");
  }
  /* Numbered sections render straight from details.sections. Section 04
     (Shot list) is rendered from the looks + take instead of its empty
     items list; a preset renders as the arrow grid; a callout as a box. */
  function sectionsHtml() {
    if (!sections) return "";
    return sections.map(function (sec) {
      var h = '<h3><span class="no">' + esc(sec.number) + "</span>" + esc(sec.title) + "</h3>";
      if (sec.title === "Shot list") return h + looksHtml();
      if (sec.items && sec.items.length) h += checksHtml(sec.items);
      if (sec.preset && sec.preset.length) {
        h += '<div class="preset" style="margin-top:10px">' + sec.preset.map(function (p) {
          return "<div><b>" + (p.direction === "down" ? "&darr;" : "&uarr;") + " " + esc(p.label) + "</b>" + esc(p.amount) + "</div>";
        }).join("") + "</div>";
      }
      if (sec.callout) {
        /* the callout's "Light → Pose → Outfit" order is bold in the book */
        var co = esc(sec.callout).replace(/Light \u2192 Pose \u2192 Outfit/, "<strong>Light &rarr; Pose &rarr; Outfit</strong>");
        h += '<div class="callout">' + co + "</div>";
      }
      return h;
    }).join("");
  }

  var html = '<div class="hs-inner">' +
    '<div class="topline"><span class="r"></span><span class="who">' + esc(masthead).replace(/ /g, "&nbsp;") + '</span><span class="r"></span></div>' +
    "<h2>" + headlineHtml + "</h2>" +
    (sub ? '<p class="sub">' + esc(sub) + "</p>" : "") +
    '<div class="btnrow admin-only" style="margin:0 0 16px"><button type="button" class="btn small" id="shootEditBtn">Edit call sheet</button></div>' +
    '<div class="specs" aria-label="Quick specs">' + specs.map(function (sp) {
      return '<div class="spec"><div class="a">' + esc(sp.a) + '</div><div class="b">' + esc(sp.b) + "</div></div>";
    }).join("") + "</div>" +
    sectionsHtml() +
    '<p class="footline">' + esc(d.footline || "Headshots \u00b7 JAYCIE J") + "</p></div>";
  body.innerHTML = html;
  if(isAdmin){var inner=body.querySelector(".hs-inner");universalMenu(inner,[["Edit call sheet details",function(){adminHeadshots(s);}],["Add look",function(){adminLook(s,null);}]]);body.querySelectorAll(".look").forEach(function(node,i){var f=fl[i];if(f)universalMenu(node,[["Edit look",function(){adminLook(s,f);}],["Delete look",function(){deleteRecord("shoot_frames",f,"look").then(function(){openShoot(s);});}]]);});}
  bindMarkButtons(body);
  var eb = el("shootEditBtn"); if (eb) eb.addEventListener("click", function () { openShootForm(s); });
}

/* ---------- shoot form / frame form ---------- */
function openShootForm(s) {
  nextEditor={kind:"shoot",args:[s&&s.id]};
  var form = openForm(s ? "Edit call sheet" : "New shoot",
    '<label>Title</label><input name="title" value="' + esc(s ? s.title : "") + '" required />' +
    '<label>Date</label><input type="date" name="shoot_date" value="' + esc(s && s.shoot_date ? s.shoot_date : "") + '" /><p class="hint">Leave blank to keep it in the “Needs a date” tray.</p>' +
    '<label>Call time</label><input name="call_time" value="' + esc(s ? s.call_time : "") + '" placeholder="e.g. 10:00 AM" />' +
    '<label>Location</label><input name="location" value="' + esc(s ? s.location : "") + '" />' +
    '<label>Status</label><select name="status">' + ["Planning", "Ready", "Shot", "Posted"].map(function (v) { return '<option value="' + v + '"' + (s && s.status === v ? " selected" : "") + ">" + v + "</option>"; }).join("") + "</select>" +
    '<label>Notes</label><textarea name="notes">' + esc(s ? s.notes : "") + "</textarea>" +
    '<label>Team notes</label><textarea name="team_notes">' + esc(s ? s.team_notes : "") + "</textarea>" +
    '<div class="btnrow"><button class="btn" type="submit">Save shoot</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var payload = {
      title: formVal(form, "title"),
      shoot_date: formVal(form, "shoot_date") || null,
      call_time: formVal(form, "call_time") || null,
      location: formVal(form, "location") || null,
      status: formVal(form, "status") || "Planning",
      notes: formVal(form, "notes") || null,
      team_notes: formVal(form, "team_notes") || null
    };
    var res = s ? await db.from("shoots").update(payload).eq("id", s.id) : await db.from("shoots").insert(payload);
    if (res.error) { showError("Could not save shoot: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
    if (s) openShoot(s);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
function openFrameForm(shoot) {
  nextEditor={kind:"frame",args:[shoot.id]};
  var form = openForm("Add a look",
    '<label>Look name</label><input name="look_name" required />' +
    '<label>Notes</label><textarea name="notes"></textarea>' +
    '<div class="btnrow"><button class="btn" type="submit">Add look</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var order = shootFrames(shoot.id).length + 1;
    var res = await db.from("shoot_frames").insert({
      shoot_id: shoot.id, look_name: formVal(form, "look_name"),
      look_order: order, notes: formVal(form, "notes") || null, shot: false, posted: false, checklist: []
    });
    if (res.error) { showError("Could not add look: " + res.error.message); return; }
    closeOv("formOverlay"); await loadAll(); openShoot(shoot);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addShootBtn").addEventListener("click", function () { openShootForm(null); });

/* ---------- equipment ---------- */
function renderEquipment() {
  var g = el("equipGrid"); g.innerHTML = "";
  DEPTS.forEach(function (dept) {
    var items = equipment.filter(function (e) { return e.dept === dept; });
    var cover = covers[dept] && covers[dept].cover_data_uri;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "seccard";
    btn.setAttribute("aria-label", "Open the " + dept + " board, " + items.length + " items");
    var img = cover
      ? '<img src="' + esc(cover) + '" alt="" loading="lazy">'
      : '<span class="nocover">' + esc(dept) + "</span>";
    btn.innerHTML = '<span class="ph">' + img + '</span>' +
      '<span class="rule" style="display:block"></span>' +
      '<span class="foot"><span class="nm">' + esc(dept) + '<span class="countpill">' + items.length + ' items</span></span><span class="disc" aria-hidden="true">&rarr;</span></span>';
    btn.addEventListener("click", function () { openEquip(dept); });
    var wrap=document.createElement("div");wrap.appendChild(btn);universalMenu(wrap,[["Edit board artwork",function(){adminBoard(dept);}]]);g.appendChild(wrap);
  });
}
function openEquip(dept) {
  curDept = dept;
  var items = equipment.filter(function (e) { return e.dept === dept; });
  var cover = covers[dept];
  el("eqTitle").textContent = dept;
  el("eqSub").textContent = items.length + " items · drawings show the type; a photo on an item is that item itself";
  var banner = el("eqBanner");
  if (cover && cover.banner_data_uri) { banner.src = cover.banner_data_uri; el("eqBannerWrap").hidden = false; }
  else if (cover && cover.cover_data_uri) { banner.src = cover.cover_data_uri; el("eqBannerWrap").hidden = false; }
  else el("eqBannerWrap").hidden = true;
  el("eqItems").innerHTML = items.map(function (e) {
    /* No photo on the item: board illustration if there is one, else a
       plain placeholder — never a broken image. */
    var thumb = e.photo_data_uri
      ? '<img class="photo" src="' + esc(e.photo_data_uri) + '" alt="Photo of ' + esc(e.name) + '">'
      : (cover && cover.cover_data_uri ? '<img class="illus" src="' + esc(cover.cover_data_uri) + '" alt="">' : '<span class="nophoto">No photo yet</span>');
    var meta = [];
    if (e.qty) meta.push("Qty " + esc(e.qty));
    if (e.owner) meta.push("Owner: " + esc(e.owner));
    var lines = "";
    if (e.details) lines += "<p>" + esc(e.details) + "</p>";
    if (meta.length) lines += "<p>" + meta.join(" · ") + "</p>";
    if (e.notes) lines += "<p>" + esc(e.notes) + "</p>";
    if (!e.photo_data_uri) lines += "<p><em>Drawing shows the type, not this item.</em></p>";
    var status = e.status ? '<span class="statuspill">' + esc(e.status) + "</span>" : "";
    var admin = '<div class="btnrow admin-only" style="margin-top:8px">' +
      '<button type="button" class="btn small ghost" data-edit-item="' + e.id + '">Edit</button>' +
      '<button type="button" class="btn small danger" data-remove-item="' + e.id + '">Remove</button></div>';
    return '<div class="itemcard"><div class="thumb">' + thumb + "</div><div><h4>" + esc(e.name) + "</h4>" + lines + status + admin + "</div></div>";
  }).join("") || '<p class="muted">No items on this board yet.</p>';
  el("eqItems").querySelectorAll(".thumb img.photo").forEach(function (img) {
    img.style.cursor = "zoom-in";
    img.addEventListener("click", function () { viewPhoto(img.getAttribute("src")); });
  });
  el("eqItems").querySelectorAll("[data-edit-item]").forEach(function (b) {
    b.addEventListener("click", function () {
      var item = equipment.find(function (x) { return x.id === b.getAttribute("data-edit-item"); });
      if (item) openItemForm(dept, item);
    });
  });
  el("eqItems").querySelectorAll("[data-remove-item]").forEach(function (b) {
    b.addEventListener("click", async function () {
      if (!confirm("Remove this item?")) return;
      var res = await db.from("equipment").delete().eq("id", b.getAttribute("data-remove-item"));
      if (res.error) { showError("Could not remove item: " + res.error.message); return; }
      await loadAll(); openEquip(dept);
    });
  });
  openOv("equipOverlay");
}
el("addItemBtn").addEventListener("click", function () { if (curDept) openItemForm(curDept, null); });

function openItemForm(dept, item) {
  nextEditor={kind:"item",args:[item&&item.id,dept]};
  var deptOpts = DEPTS.map(function (d) { return '<option value="' + esc(d) + '"' + (dept === d ? " selected" : "") + ">" + esc(d) + "</option>"; }).join("");
  var form = openForm(item ? "Edit item" : "Add an item",
    '<label>Board</label><select name="dept">' + deptOpts + "</select>" +
    '<label>Name</label><input name="name" value="' + esc(item ? item.name : "") + '" required />' +
    '<label>Qty</label><input name="qty" value="' + esc(item ? item.qty : "") + '" />' +
    '<label>Details</label><textarea name="details">' + esc(item ? item.details : "") + "</textarea>" +
    '<label>Status</label><input name="status" value="' + esc(item ? item.status : "") + '" />' +
    '<label>Owner</label><input name="owner" value="' + esc(item ? item.owner : "") + '" />' +
    '<label>Notes</label><textarea name="notes">' + esc(item ? item.notes : "") + "</textarea>" +
    '<label>Photo of this item</label><input type="file" name="photo" accept="image/*" /><p class="hint">Saved with the item itself. Leave blank to keep the current photo.</p>' +
    (item && item.photo_data_uri ? '<p class="hint">A photo is already saved on this item.</p>' : "") +
    '<div class="btnrow"><button class="btn" type="submit">Save item</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var file = form.elements["photo"] && form.elements["photo"].files[0];
    var done = function (photoDataUri) {
      var payload = {
        dept: formVal(form, "dept"), name: formVal(form, "name"),
        qty: formVal(form, "qty") || null, details: formVal(form, "details") || null,
        status: formVal(form, "status") || null, owner: formVal(form, "owner") || null,
        notes: formVal(form, "notes") || null
      };
      if (photoDataUri) payload.photo_data_uri = photoDataUri;
      var req = item
        ? db.from("equipment").update(payload).eq("id", item.id)
        : db.from("equipment").insert(payload);
      req.then(function (res) {
        if (res.error) { showError("Could not save item: " + res.error.message); return; }
        closeOv("formOverlay");
        loadAll().then(function () { openEquip(formVal(form, "dept")); });
      });
    };
    if (file) {
      var reader = new FileReader();
      reader.onload = function () { done(reader.result); };
      reader.onerror = function () { showError("Could not read that photo file."); };
      reader.readAsDataURL(file);
    } else done(null);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}

/* ---------- partnerships + idea bank ---------- */
function productIdeas(id) {
  return ideas.filter(function (x) { return x.product_id === id; })
    .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
}
function pillBtn(p, field, label) {
  var on = !!p[field];
  return '<button type="button" class="pill' + (on ? " on" : "") + '" data-prod="' + p.id + '" data-field="' + field + '"' + (isAdmin ? "" : " disabled") + ">" + (on ? "✓ " : "") + label + "</button>";
}
function pillsHtml(p) {
  return '<div class="pills">' + pillBtn(p, "have_it", "Have it") + pillBtn(p, "filmed_it", "Filmed it") + pillBtn(p, "incoming", "Incoming") + "</div>";
}
async function toggleProduct(id, field) {
  if (!isAdmin) return;
  var p = products.find(function (x) { return x.id === id; });
  if (!p) return;
  var val = !p[field];
  var patch = {}; patch[field] = val;
  /* Have it and Incoming never overlap: one arriving unchecks the other. */
  if (val && field === "have_it") patch.incoming = false;
  if (val && field === "incoming") patch.have_it = false;
  var res = await db.from("products").update(patch).eq("id", id);
  if (res.error) { showError("Could not update product: " + res.error.message); return; }
  await loadAll();
  if (curProduct && !el("productOverlay").hidden) openProductDetail(curProduct.id);
}
function bindPills(root) {
  root.querySelectorAll(".pill[data-prod]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleProduct(b.getAttribute("data-prod"), b.getAttribute("data-field"));
    });
  });
}

var selectedPartnershipIndustry=null;
function productImage(p){var n=Number(p&&p.sort_order);return (window.HABITAT_PRODUCT_IMAGES||{})[n]||(p&&p.image_data_uri);}
function renderPartnerships() {
  var have = products.filter(function (p) { return p.have_it; }).length;
  var filmed = products.filter(function (p) { return p.filmed_it; }).length;
  var incoming = products.filter(function (p) { return p.incoming; }).length;
  var tofilm = products.filter(function (p) { return p.have_it && !p.filmed_it; }).length;
  el("prodCounts").textContent = products.length + " products";
  var due = products.filter(function (p) { return p.post_by; });
  el("prodDueLine").textContent = due.length ? due.length+" with posting deadlines" : "";
  var g = el("prodGrid"); g.className = "grid2"; g.innerHTML = "";
  var list = products.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  function industry(product){var brand=brands.find(function(b){return b.id===product.brand_id;});return brand?brandIndustry(brand):"Needs Review";}
  function matches(p){return prodFilter==="tofilm"?p.have_it&&!p.filmed_it:prodFilter==="incoming"?p.incoming:prodFilter==="need"?!p.have_it&&!p.incoming:true;}
  var filtered=list.filter(matches);
  if(!selectedPartnershipIndustry){
    var categories=Array.from(new Set(list.map(industry))).sort();
    categories.forEach(function(cat){
      var members=list.filter(function(p){return industry(p)===cat;});var visible=members.filter(matches);
      if(prodFilter!=="all"&&!visible.length)return;
      var covers=members.filter(function(p){return !!productImage(p);}).slice(0,4);var cover=covers[0];
      var card=document.createElement("button");card.type="button";card.className="seccard";
      card.innerHTML='<span class="ph partnership-collage">'+(covers.length?covers.map(function(p){return '<img src="'+esc(productImage(p))+'" alt="" loading="lazy">';}).join(''):'<span class="nocover">'+esc(cat)+'</span>')+'</span><span class="rule" style="display:block"></span><span class="foot"><span class="nm">'+esc(cat)+'<span style="display:block;font-size:11px;color:#000;font-weight:400;margin-top:4px">'+visible.length+' products</span></span><span class="disc" aria-hidden="true">&rarr;</span></span>';
      card.onclick=function(){selectedPartnershipIndustry=cat;renderPartnerships();g.scrollIntoView({block:"start"});};g.appendChild(card);
    });if(!g.children.length)g.innerHTML='<p class="muted">No matching products.</p>';return;
  }
  var back=document.createElement("button");back.type="button";back.className="backbtn habitat-local-return";back.style.gridColumn="1 / -1";back.textContent="‹ All partnerships";back.onclick=function(){selectedPartnershipIndustry=null;renderPartnerships();};g.appendChild(back);
  var heading=document.createElement("h3");heading.className="font-display";heading.style.gridColumn="1 / -1";heading.textContent=selectedPartnershipIndustry;g.appendChild(heading);
  var shown=0;
  filtered.filter(function(p){return industry(p)===selectedPartnershipIndustry;}).forEach(function(p){
    shown++;
    var card = document.createElement("div");
    card.className = "vcard";
    var thumb = p.image_data_uri
      ? '<img src="' + esc(productImage(p)) + '" alt="">'
      : '<span class="nophoto">No photo yet</span>';
    var dueBadge = p.post_by ? '<span class="duebadge">Post by ' + esc(p.post_by) + "</span>" : "";
    var ideaCount = productIdeas(p.id).length;
    card.innerHTML = '<span class="ph">' + thumb + "</span>" +
      '<span class="cb"><h4>' + esc(p.name) + "</h4>" +
      '<p class="meta">' + esc(p.shop || "") + (p.price ? " · " + esc(p.price) : "") + dueBadge +
      (ideaCount ? " · " + ideaCount + " idea" + (ideaCount === 1 ? "" : "s") : "") + "</p>" +
      pillsHtml(p) + "</span>";
    card.addEventListener("click", function (e) {
      if (e.target.closest(".pill")) return;
      openProductDetail(p.id);
    });
    var wrap=document.createElement("div");wrap.appendChild(card);universalMenu(wrap,[["Edit product",function(){openProductForm(p);}],["Delete",function(){deleteRecord("products",p,"products item");}]] );g.appendChild(wrap);
  });
  if (!products.length) g.innerHTML = '<p class="muted">No products yet.</p>';
  else if (!shown) {var empty=document.createElement("p");empty.className="muted";empty.textContent="Nothing matches this filter.";g.appendChild(empty);}
  bindPills(g);
}
el("prodFilters").addEventListener("change", function (e) {prodFilter=e.target.value;renderPartnerships();});

function openProductDetail(id) {
  var p = products.find(function (x) { return x.id === id; });
  if (!p) return;
  curProduct = p;
  el("prodTitle").textContent = p.name;
  el("prodMeta").textContent = (p.shop || "") + (p.price ? " · " + p.price : "") + (p.post_by ? " · Post by " + p.post_by : "");
  el("prodFrames").innerHTML = p.image_data_uri
    ? '<div class="frame"><button type="button" id="prodPhotoBtn" aria-label="View this product photo full screen"><img src="' + esc(productImage(p)) + '" alt="Photo of ' + esc(p.name) + '"></button><div class="cap">Product</div></div>'
    : "";
  var pb = el("prodPhotoBtn"); if (pb) pb.addEventListener("click", function () { viewPhoto(productImage(p)); });
  el("prodStatus").innerHTML = pillsHtml(p);
  bindPills(el("prodStatus"));
  var html = fieldRow("Post by", p.post_by ? "Post by " + p.post_by : "");
  html += fieldRow("Shop", p.shop);
  if(/^https?:\/\//i.test(p.product_url||"")) html+=fieldRow("Product link",p.product_url,true);
  html += fieldRow("Price", p.price);
  html += fieldRow("Notes", p.notes);
  el("prodFields").innerHTML = html;
  attachProjectSource(el("prodFields"),"product_id",p,function(){if(!el("productOverlay").hidden)openProductDetail(p.id);});
  var linked=brands.filter(function(b){return brandProducts(b.id).some(function(x){return x.id===p.id;});});
  if(linked.length===1){var link=document.createElement("button");link.type="button";link.className="btn small ghost";link.textContent="View brand: "+linked[0].name+" ↗";link.onclick=function(){openBrandDetail(linked[0].id);};el("prodFields").appendChild(link);}
  renderProdIdeas(p);
  openOv("productOverlay");
}
function renderProdIdeas(p) {
  var list = productIdeas(p.id);
  var box = el("prodIdeas");
  if (!list.length) { box.innerHTML = '<p class="muted">No ideas for this product yet.</p>'; return; }
  box.innerHTML = list.map(function (idea) { return ideaRowHtml(idea); }).join("");
  bindIdeaRows(box);
}
el("prodEditBtn").addEventListener("click", function () { if (curProduct) openProductForm(curProduct); });
el("prodDeleteBtn").addEventListener("click", async function () {
  if (!curProduct || !confirm("Delete this product and its ideas?")) return;
  var res = await db.from("products").delete().eq("id", curProduct.id);
  if (res.error) { showError("Could not delete product: " + res.error.message); return; }
  closeOv("productOverlay"); curProduct = null; await loadAll();
});
el("prodAddIdeaBtn").addEventListener("click", function () { if (curProduct) openIdeaForm(null, curProduct); });

/* ---------- ideas ---------- */
var ideaFilter="all", ideaSearch="";
/* Feed Director covers, keyed by idea_id, so a planned idea wears the same
   cover here as in the feed. Signed URLs, owner session only. */
var ideaFeedCovers={}, ideaFeedCoversAt=0, ideaFeedCoversBusy=false;
async function loadIdeaFeedCovers(){
  if(!isAdmin||ideaFeedCoversBusy||Date.now()-ideaFeedCoversAt<600000)return;
  ideaFeedCoversBusy=true;
  try{
    var res=await db.from("feed_plans").select("items").order("created_at");
    if(res.error)throw res.error;
    var map={};
    (res.data||[]).forEach(function(plan){(plan.items||[]).forEach(function(it){
      if(it.idea_id&&it.cover&&!map[it.idea_id])map[it.idea_id]={path:it.cover,x:it.x,y:it.y,zoom:it.zoom};
    });});
    await Promise.all(Object.keys(map).map(async function(k){
      var signed=await db.storage.from("feed-director-covers").createSignedUrl(map[k].path,900);
      if(signed.data)map[k].url=signed.data.signedUrl;
    }));
    ideaFeedCovers=map;ideaFeedCoversAt=Date.now();
    if(activeTab()==="ideabank")renderIdeaBank();
  }catch(e){/* placeholder plates stay; never block the bank */}
  ideaFeedCoversBusy=false;
}
function ideaCover(idea){
  var fd=ideaFeedCovers[idea.id];
  if(fd&&fd.url)return{src:fd.url,x:fd.x,y:fd.y,zoom:fd.zoom};
  var p=ideaProduct(idea),img=p&&productImage(p);
  return img?{src:img}:null;
}
function ideaImgHtml(cover){
  var style="";
  if(cover.x!=null||cover.zoom!=null){
    var x=Math.max(0,Math.min(100,Number(cover.x==null?50:cover.x))),y=Math.max(0,Math.min(100,Number(cover.y==null?50:cover.y))),z=Math.max(100,Math.min(250,Number(cover.zoom||100)));
    style=' style="object-position:'+x+'% '+y+'%;transform-origin:'+x+'% '+y+'%;transform:scale('+(z/100)+')"';
  }
  return '<img src="'+esc(cover.src)+'" alt="" loading="lazy"'+style+'>';
}
function ideaProduct(idea){return products.find(function(p){return p.id===idea.product_id;})||null;}
function ideaMeta(idea){var p=ideaProduct(idea);return [idea.status||"idea",p?p.name:(idea.category||"Other")].join(" · ");}
function ideaTileHtml(idea){
  var cover=ideaCover(idea);
  return '<button type="button" class="ib-tile" data-open-idea="'+idea.id+'" aria-label="'+esc(idea.title)+'">'+
    '<span class="ib-ph">'+(cover?ideaImgHtml(cover):'<span class="ib-plate">'+esc(idea.title)+'</span>')+'</span>'+
    '<span class="ib-label">'+esc(ideaMeta(idea))+'</span></button>';
}
function ideaRowHtml(idea){
  return '<button type="button" class="ib-row" data-open-idea="'+idea.id+'"><span class="ib-row-t">'+esc(idea.title)+'</span><span class="ib-label">'+esc(ideaMeta(idea))+'</span></button>';
}
function ideaCardHtml(idea,p){return ideaTileHtml(idea);}
function bindIdeaRows(root){
  root.querySelectorAll("[data-open-idea]").forEach(function(tile){
    var idea=ideas.find(function(x){return x.id===tile.dataset.openIdea;});
    if(idea)attachProjectSource(tile,"idea_id",idea,function(){if(curProduct&&!el("productOverlay").hidden)openProductDetail(curProduct.id);});
    tile.addEventListener("click",function(){if(idea)openIdeaSheet(idea);});
  });
}
function closeIdeaSheet(){var o=el("ideaSheet");if(o)o.remove();document.body.style.overflow="";}
function openIdeaSheet(idea){
  closeIdeaSheet();
  var p=ideaProduct(idea),cover=ideaCover(idea),st=idea.status||"idea";
  var o=document.createElement("div");o.id="ideaSheet";o.className="ib-sheet";
  o.innerHTML='<div class="ib-sheet-in"><button type="button" class="ib-back">← Back to ideas</button>'+
    (cover?'<div class="ib-hero">'+ideaImgHtml(cover)+'</div>':'')+
    '<p class="ib-kicker">'+esc(ideaMeta(idea))+'</p><h3 class="ib-title">'+esc(idea.title)+'</h3>'+
    (idea.body?'<p class="ib-body">'+esc(idea.body)+'</p>':'')+
    (idea.voice_note_url?'<p><a class="ib-link" href="'+esc(idea.voice_note_url)+'" target="_blank" rel="noopener">Voice note</a></p>':'')+
    '<div class="ib-actions">'+
    (isAdmin?'<button type="button" class="ib-act" data-ib-cycle>Mark '+(st==="idea"?"planned":st==="planned"?"filmed":"idea")+'</button>':'')+
    (isAdmin?'<button type="button" class="ib-act" data-ib-edit>Edit idea</button>':'')+
    (isAdmin?'<button type="button" class="ib-act" data-ib-feed>Plan in Feed Director</button>':'')+
    (p?'<button type="button" class="ib-act" data-ib-product>Open product</button>':'')+
    '</div><p class="ib-note" aria-live="polite"></p>'+
    (isAdmin?'<details class="ib-more"><summary>More</summary><button type="button" class="ib-act ib-danger" data-ib-delete>Delete idea</button></details>':'')+
    '</div>';
  document.body.appendChild(o);document.body.style.overflow="hidden";
  o.querySelector(".ib-back").addEventListener("click",closeIdeaSheet);
  o.addEventListener("click",function(e){if(e.target===o)closeIdeaSheet();});
  var note=o.querySelector(".ib-note");
  var cyc=o.querySelector("[data-ib-cycle]");if(cyc)cyc.addEventListener("click",async function(){
    var next=st==="idea"?"planned":st==="planned"?"filmed":"idea";
    var res=await db.from("ideas").update({status:next}).eq("id",idea.id);
    if(res.error){note.textContent="Could not update: "+res.error.message;return;}
    await loadAll();var fresh=ideas.find(function(x){return x.id===idea.id;});if(fresh)openIdeaSheet(fresh);
  });
  var ed=o.querySelector("[data-ib-edit]");if(ed)ed.addEventListener("click",function(){closeIdeaSheet();openIdeaForm(idea,null);});
  var fd=o.querySelector("[data-ib-feed]");if(fd)fd.addEventListener("click",async function(){
    fd.disabled=true;note.textContent="Adding to Feed Director…";
    try{
      if(window.HabitatFeedDirector&&window.HabitatFeedDirector.addIdea)await window.HabitatFeedDirector.addIdea(idea);
      closeIdeaSheet();el("tabbtn-feeddirector").click();
    }catch(e){fd.disabled=false;note.textContent=e.message||"Could not add it. Try again.";}
  });
  var pr=o.querySelector("[data-ib-product]");if(pr)pr.addEventListener("click",function(){closeIdeaSheet();openProductDetail(p.id);});
  var del=o.querySelector("[data-ib-delete]");if(del)del.addEventListener("click",async function(){
    if(!confirm("Delete this idea?"))return;
    var res=await db.from("ideas").delete().eq("id",idea.id);
    if(res.error){note.textContent="Could not delete: "+res.error.message;return;}
    closeIdeaSheet();await loadAll();
    if(curProduct&&!el("productOverlay").hidden)openProductDetail(curProduct.id);
  });
}
function renderIdeaBank(){
  loadIdeaFeedCovers();
  var total=ideas.length;
  el("ideaCounts").textContent=total+" idea"+(total===1?"":"s");
  var box=el("ideaGroups");box.innerHTML="";
  var rail=document.createElement("div");rail.className="ib-rail";
  [["all","All"],["idea","Ideas"],["planned","Planned"],["filmed","Filmed"]].forEach(function(f){
    var n=f[0]==="all"?total:ideas.filter(function(i){return (i.status||"idea")===f[0];}).length;
    var b=document.createElement("button");b.type="button";b.className="ib-tab"+(ideaFilter===f[0]?" ib-on":"");
    b.textContent=f[1]+" "+n;b.addEventListener("click",function(){ideaFilter=f[0];renderIdeaBank();});rail.appendChild(b);
  });
  var search=document.createElement("input");search.className="ib-search";search.type="search";search.placeholder="Search ideas";search.value=ideaSearch;
  search.setAttribute("aria-label","Search ideas");
  search.addEventListener("input",function(){ideaSearch=search.value;var pos=search.selectionStart;renderIdeaBank();var s2=box.querySelector(".ib-search");if(s2){s2.focus();s2.setSelectionRange(pos,pos);}});
  rail.appendChild(search);box.appendChild(rail);
  var q=ideaSearch.trim().toLowerCase();
  var list=ideas.filter(function(i){
    if(ideaFilter!=="all"&&(i.status||"idea")!==ideaFilter)return false;
    if(!q)return true;var p=ideaProduct(i);
    return [i.title,i.body,i.category,p&&p.name].join(" ").toLowerCase().indexOf(q)>-1;
  });
  if(!list.length){var e=document.createElement("p");e.className="ib-empty";e.textContent=total?"Nothing matches. Clear the search or pick another tab.":"No ideas yet. Add an idea to begin.";box.appendChild(e);return;}
  var grid=document.createElement("div");grid.className="ib-grid";
  grid.innerHTML=list.map(ideaTileHtml).join("");box.appendChild(grid);bindIdeaRows(grid);
}

/* ---------- product form ---------- */
function productFormHtml(p) {
  var imgField = (p && p.image_data_uri && p.image_data_uri.indexOf("data:") === 0) ? "" : (p ? p.image_data_uri : "");
  return "" +
    '<label>Name</label><input name="name" value="' + esc(p ? p.name : "") + '" required />' +
    '<label>Shop / seller</label><input name="shop" value="'+esc(p?p.shop:"")+'" required />'+
    '<label>Linked brand</label><select name="brand_id" required><option value="">Select brand</option>'+projectOptionRows(brands.slice().sort(function(a,b){return a.name.localeCompare(b.name);}),p&&p.brand_id,"name")+'</select>'+
    '<label>Product / shop link</label><input type="url" name="product_url" value="' + esc(p ? p.product_url : '') + '" placeholder="https://…" />' +
    '<label>Price</label><input name="price" value="' + esc(p ? p.price : "") + '" placeholder="$0.00" />' +
    '<label>Post by (existing)</label><input name="post_by" value="' + esc(p ? p.post_by : "") + '" placeholder="YYYY-MM-DD" />' + '<label>Pulse deadline date</label><input type="date" name="post_by_date" value="'+esc(p&&/^\d{4}-\d{2}-\d{2}$/.test(p.post_by||"")?p.post_by:"")+'" /><p class="hint">Select the full deadline date to receive Pulse reminders.</p>' +
    '<label>Photo URL</label><input name="image_data_uri" value="' + esc(imgField) + '" placeholder="https://…" />' +
    '<label>Photo upload</label><input type="file" name="photo" accept="image/*" /><p class="hint">Saved with the product. Leave blank to keep the current photo.</p>' +
    '<label>Notes</label><textarea name="notes">' + esc(p ? p.notes : "") + "</textarea>" +
    '<div class="btnrow"><button class="btn" type="submit">Save product</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>';
}
function openProductForm(p, presetBrand) {
  nextEditor={kind:"product",args:[p&&p.id,presetBrand||null]};
  var form = openForm(p ? "Edit product" : "Add a product", productFormHtml(p).replace('<div class="btnrow">','<label><input type="checkbox" name="remove_image"> Remove product image</label><div class="btnrow">'));
  if(presetBrand&&!p){var brand=brands.find(function(b){return b.id===presetBrand;});if(brand){form.elements.shop.value=brand.name;form.elements.brand_id.value=brand.id;}}
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var file = form.elements["photo"] && form.elements["photo"].files[0];
    var done = function (photoDataUri) {
      var payload = {
        name: formVal(form, "name"),
        shop: formVal(form, "shop"),
        brand_id: formVal(form,"brand_id")||null,
        product_url: /^https?:\/\//i.test(formVal(form,"product_url")) ? formVal(form,"product_url") : null,
        price: formVal(form, "price") || null,
        post_by: formVal(form,"post_by_date") || formVal(form, "post_by") || null,
        notes: formVal(form, "notes") || null
      };
      if (photoDataUri) payload.image_data_uri = photoDataUri;
      else if(form.elements.remove_image && form.elements.remove_image.checked)payload.image_data_uri=null;
      else if (formVal(form, "image_data_uri")) payload.image_data_uri = formVal(form, "image_data_uri");
      var req = p
        ? db.from("products").update(payload).eq("id", p.id)
        : db.from("products").insert(Object.assign(payload, { sort_order: products.length + 1 }));
      req.then(function (res) {
        if (res.error) { showError("Could not save product: " + res.error.message); return; }
        closeOv("formOverlay");
        loadAll().then(function () { if (p) openProductDetail(p.id); });
      });
    };
    if (file) {
      var reader = new FileReader();
      reader.onload = function () { done(reader.result); };
      reader.onerror = function () { showError("Could not read that photo file."); };
      reader.readAsDataURL(file);
    } else done(null);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addProductBtn").addEventListener("click", function () { openProductForm(null); });

/* ---------- idea form ---------- */
function openIdeaForm(idea, presetProduct) {
  nextEditor={kind:"idea",args:[idea&&idea.id,presetProduct&&presetProduct.id]};
  var opts = products.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); })
    .map(function (p) {
      var sel = idea ? idea.product_id === p.id : (presetProduct && presetProduct.id === p.id);
      return '<option value="' + p.id + '"' + (sel ? " selected" : "") + ">" + esc(p.name) + "</option>";
    }).join("");
  var form = openForm(idea ? "Edit idea" : "Add an idea",
    '<label>Category</label><select name="category">'+["Music","Visuals","Performance","Product","Business","Other"].map(function(c){return '<option'+(c===(idea?idea.category:presetProduct?"Product":"Music")?' selected':'')+'>'+c+'</option>';}).join('')+'</select><label>Related product (optional)</label><select name="product_id"><option value="">None</option>' + opts + "</select>" +
    '<label>Title</label><input name="title" value="' + esc(idea ? idea.title : "") + '" required />' +
    '<label>Idea</label><textarea name="body">' + esc(idea ? idea.body : "") + "</textarea>" +
    '<label>Status</label><select name="status">' + ["idea", "planned", "filmed"].map(function (v) {
      return '<option value="' + v + '"' + (idea && idea.status === v ? " selected" : "") + ">" + v + "</option>";
    }).join("") + "</select>" +
    '<label>Voice note link</label><input name="voice_note_url" value="' + esc(idea ? idea.voice_note_url : "") + '" placeholder="https://… (optional)" />' +
    '<div class="btnrow"><button class="btn" type="submit">Save idea</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var pid = formVal(form, "product_id");
    var payload = {
      product_id: pid||null,
      category: formVal(form,"category")||"Other",
      title: formVal(form, "title"),
      body: formVal(form, "body") || null,
      status: formVal(form, "status") || "idea",
      voice_note_url: formVal(form, "voice_note_url") || null
    };
    var res;
    if (idea) res = await db.from("ideas").update(payload).eq("id", idea.id).select("id").single();
    else {
      payload.sort_order = productIdeas(pid).length + 1;
      res = await db.from("ideas").insert(payload).select("id").single();
    }
    if (res.error) { showError("Could not save idea: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
    if (curProduct && !el("productOverlay").hidden) openProductDetail(curProduct.id);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addIdeaBtn").addEventListener("click", function () { openIdeaForm(null, null); });

/* ---------- brand board ---------- */
/* One place that keeps all the brands. The "sent" lane is seeded from
   the distinct shops in the Partnerships products; the dream brands and
   magazines come from Jaycie's brand board. Partnered and Worked with
   start empty — she marks those in the app. */
var BRAND_LANES = [
  { k: "purchased", label: "Purchased" },
  { k: "sent", label: "Sent me something" },
  { k: "partnered", label: "Collaborated with" },
  { k: "dream", label: "Dream brands" },
  { k: "magazine", label: "Magazines" }
];
function laneLabel(k) {
  var lane = BRAND_LANES.find(function (l) { return l.k === (k==="worked"?"partnered":k); });
  return lane ? lane.label : k;
}
function brandProducts(id) {
  var b=brands.find(function(b){return b.id===id;});return products.filter(function(p){return p.brand_id?p.brand_id===id:!!b&&String(p.shop||"").trim().toLowerCase()===String(b.name||"").trim().toLowerCase();});
}
function brandLogoHtml(b, size) {
  if (b.logo_data_uri) return '<img src="' + esc(b.logo_data_uri) + '" alt="">';
  var initials = b.name.replace(/^@/, "").split(/[\s&]+/).filter(Boolean).slice(0, 2)
    .map(function (w) { return w[0].toUpperCase(); }).join("");
  return "<span>" + esc(initials || "?") + "</span>";
}
var BRAND_INDUSTRIES = ["Beauty & Skincare","Hair","Fashion & Activewear","Jewelry & Accessories","Technology & Creative Equipment","Food & Beverage","Health & Wellness","Home & Lifestyle","Travel & Hospitality","Entertainment & Digital Platforms","Business & Education","Media & Publications","Needs Review"];
var selectedBrandLane = null, brandGroupMode = "industry";
function brandIndustry(b){return b.industry||"Needs Review";}
function brandRelationship(b){return b.lane==="magazine"?"Not specified":laneLabel(b.lane);}
function renderBrandBoard() {
  var box = el("brandLanes");
  if (!box) return;
  var groups=brandGroupMode==="industry"?BRAND_INDUSTRIES.filter(function(k){return k!=="Needs Review"||brands.some(function(b){return brandIndustry(b)===k;});}).map(function(k){return {k:k,label:k};}):BRAND_LANES.map(function(l){return {k:l.k,label:l.k==="magazine"?"Not specified":l.label};});
  function inGroup(b,k){return (brandGroupMode==="industry"?brandIndustry(b):(b.lane==="worked"?"partnered":b.lane))===k;}
  var counts=groups.map(function(l){return brands.filter(function(b){return inGroup(b,l.k);}).length;});
  el("brandCounts").textContent = brands.length + " brands";
  box.innerHTML = "";
  if (!brands.length) {
    box.innerHTML = '<p class="muted">No brands yet.</p>';
    return;
  }
  if (!selectedBrandLane) {
    var chooser=document.createElement("select");chooser.setAttribute("aria-label","Group brands by");chooser.innerHTML='<option value="industry">By industry</option><option value="relationship">By relationship</option>';chooser.value=brandGroupMode;chooser.onchange=function(){brandGroupMode=chooser.value;selectedBrandLane=null;renderBrandBoard();};box.appendChild(chooser);
    var entrance=document.createElement("div"); entrance.className="grid2";
    groups.forEach(function(lane,i){
      var card=document.createElement("button");card.type="button";card.className="typecard";
      card.style.cssText="padding:20px 12px;text-align:left";
      card.innerHTML='<span class="cb"><strong class="font-display" style="font-size:20px">'+esc(lane.label)+'</strong><span class="meta" style="display:block;margin-top:8px">'+counts[i]+' brands</span></span>';
      card.onclick=function(){selectedBrandLane=lane.k;renderBrandBoard();box.scrollIntoView({block:"start"});};
      entrance.appendChild(card);
    });
    box.appendChild(entrance);return;
  }
  var back=document.createElement("button");back.type="button";back.className="backbtn habitat-local-return";back.textContent="‹ Brand Board";back.onclick=function(){selectedBrandLane=null;renderBrandBoard();box.scrollIntoView({block:"start"});};box.appendChild(back);
  groups.filter(function(lane){return lane.k===selectedBrandLane;}).forEach(function (lane) {
    var list = brands.filter(function (b) { return inGroup(b,lane.k); })
      .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    var div = document.createElement("div");
    div.className = "brandlane";
    var head = document.createElement("h3");
    head.className = "font-display";
    head.textContent = lane.label + " · " + list.length;
    div.appendChild(head);
    if (!list.length) {
      var none = document.createElement("p");
      none.className = "muted";
      none.textContent = lane.k === "partnered"
        ? "No collaborations yet."
        : "Nothing here yet.";
      div.appendChild(none);
    } else {
      var grid = document.createElement("div");
      grid.className = "brandgrid";
      list.forEach(function (b) {
        var prods = brandProducts(b.name);
        var card = document.createElement("button");
        card.type = "button"; card.className = "brandcard";
        card.setAttribute("aria-label", "View " + b.name);
        card.innerHTML = '<span class="logo">' + brandLogoHtml(b) + '</span><span class="bbody"><span class="nm">' + esc(b.name) + "</span>" +
          '<span class="ct">'+esc(brandGroupMode==="industry"?brandRelationship(b):brandIndustry(b))+"</span>"+
          (prods.length ? '<span class="ct">' + prods.length + " product" + (prods.length === 1 ? "" : "s") + "</span>" : "") + "</span>";
        card.addEventListener("click", function () { openBrandDetail(b.id); });
        grid.appendChild(card);
        if (isAdmin) { var edit = document.createElement("button"); edit.type="button"; edit.className="btn small ghost"; edit.textContent="Edit "+b.name; edit.addEventListener("click",function(){openBrandForm(b);}); var wrap=document.createElement("div"); card.replaceWith(wrap); wrap.append(card);universalMenu(wrap,[["Edit brand",function(){openBrandForm(b);}],["Delete",function(){deleteRecord("brands",b,"brands item");}]] ); }
      });
      div.appendChild(grid);
    }
    box.appendChild(div);
  });
}
function openBrandDetail(id) {
  var b = brands.find(function (x) { return x.id === id; });
  if (!b) return;
  curBrand = b;
  el("brandTitle").textContent = b.name;
  el("brandMeta").textContent = brandIndustry(b);
  el("brandFrames").innerHTML = b.logo_data_uri
    ? '<div class="frame"><button type="button" id="brandPhotoBtn" aria-label="View this brand logo full screen"><img src="' + esc(b.logo_data_uri) + '" alt="Logo for ' + esc(b.name) + '"></button><div class="cap">Logo</div></div>'
    : "";
  var pb = el("brandPhotoBtn"); if (pb) pb.addEventListener("click", function () { viewPhoto(b.logo_data_uri); });
  var html = fieldRow("Industry", brandIndustry(b)) + fieldRow("Relationship", brandRelationship(b));
  html += fieldRow("Notes", b.notes);
  el("brandFields").innerHTML = html;
  attachProjectSource(el("brandFields"),"brand_id",b,function(){if(!el("brandOverlay").hidden)openBrandDetail(b.id);});
  var prods = brandProducts(b.name);
  var box = el("brandProducts");
  if (!prods.length) {
    box.innerHTML = '<p class="muted">No products from this brand in Partnerships yet.</p>';
  } else {
    box.innerHTML = "";
    var g2 = document.createElement("div");
    g2.className = "grid2";
    prods.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "vcard";
      var thumb = p.image_data_uri
        ? '<img src="' + esc(productImage(p)) + '" alt="">'
        : '<span class="nophoto">No photo yet</span>';
      card.innerHTML = '<span class="ph">' + thumb + "</span>" +
        '<span class="cb"><h4>' + esc(p.name) + "</h4>" +
        '<p class="meta">' + esc(p.shop || "") + (p.price ? " · " + esc(p.price) : "") + "</p></span>";
      card.addEventListener("click", function () { openProductDetail(p.id); });
      g2.appendChild(card);
    });
    box.appendChild(g2);
  }
  if(isAdmin){var add=document.createElement("button");add.type="button";add.className="btn small ghost";add.textContent="+ Add product for "+b.name;add.onclick=function(){openProductForm(null,b.id);};box.appendChild(add);}
  openOv("brandOverlay");
}
el("brandEditBtn").addEventListener("click", function () { if (curBrand) openBrandForm(curBrand); });
el("brandDeleteBtn").addEventListener("click", async function () {
  if (!curBrand || !confirm("Delete this brand from the board?")) return;
  var res = await db.from("brands").delete().eq("id", curBrand.id);
  if (res.error) { showError("Could not delete brand: " + res.error.message); return; }
  closeOv("brandOverlay"); curBrand = null; await loadAll();
});

function brandFormHtml(b) {
  var laneOpts = BRAND_LANES.map(function (l) {
    return '<option value="' + l.k + '"' + (b && (b.lane==="worked"?"partnered":b.lane) === l.k ? " selected" : "") + ">" + (l.k==="magazine"?"Not specified":l.label) + "</option>";
  }).join("");
  return "" +
    '<label>Name</label><input name="name" value="' + esc(b ? b.name : "") + '" required />' +
    '<label>Industry</label><select name="industry">'+BRAND_INDUSTRIES.map(function(k){return '<option value="'+esc(k)+'"'+((b?brandIndustry(b):"Needs Review")===k?' selected':'')+'>'+esc(k)+'</option>';}).join('')+'</select>' + '<label>Relationship</label><select name="lane">' + laneOpts + "</select>" +
    '<label>Logo image URL (optional)</label><input name="logo_url" type="url" placeholder="https://…" /><label>Logo upload</label><input type="file" name="logo" accept="image/*" /><p class="hint">Optional. Saved with the brand. Leave blank to keep the current logo.</p>' +
    (b && b.logo_data_uri ? '<p class="hint">A logo is already saved on this brand.</p>' : "") +
    '<label>Notes</label><textarea name="notes">' + esc(b ? b.notes : "") + "</textarea>" +
    '<div class="btnrow"><button class="btn" type="submit">Save brand</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>';
}
function openBrandForm(b) {
  nextEditor={kind:"brand",args:[b&&b.id]};
  var form = openForm(b ? "Edit brand" : "Add a brand", brandFormHtml(b).replace('<div class="btnrow">','<label><input type="checkbox" name="remove_logo"> Remove logo</label><div class="btnrow">'));
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var file = form.elements["logo"] && form.elements["logo"].files[0];
    var done = function (logoDataUri) {
      var payload = {
        name: formVal(form, "name"),
        lane: formVal(form, "lane") || "dream",
        industry: formVal(form,"industry") || "Needs Review",
        notes: formVal(form, "notes") || null
      };
      if (logoDataUri) payload.logo_data_uri = logoDataUri;
      else if(form.elements.remove_logo && form.elements.remove_logo.checked)payload.logo_data_uri=null;
      else if (/^https:\/\//i.test(formVal(form,"logo_url"))) payload.logo_data_uri = formVal(form,"logo_url");
      var req = b
        ? db.from("brands").update(payload).eq("id", b.id)
        : db.from("brands").insert(Object.assign(payload, { sort_order: brands.length + 1 }));
      req.then(function (res) {
        if (res.error) { showError("Could not save brand: " + res.error.message); return; }
        closeOv("formOverlay");
        loadAll().then(function () { if (b) openBrandDetail(b.id); });
      });
    };
    if (file) {
      var reader = new FileReader();
      reader.onload = function () { done(reader.result); };
      reader.onerror = function () { showError("Could not read that logo file."); };
      reader.readAsDataURL(file);
    } else done(null);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addBrandBtn").addEventListener("click", function () { openBrandForm(null); });

/* ---------- casting room ---------- */
/* The J's casting credentials and pipeline, from the casting-room master
   artifact and the two solo credentials pages. Internal to the hub —
   show lists never go on a sendable page. */
function castStatusLabel(s) {
  return s.status_label || (s.status === "open" ? "Open now" : s.status === "closed" ? "Closed" : "Watch");
}
function castWhoLabel(s, i) {
  return (s.who_label && s.who_label[i]) || s.who[i] || "";
}
function castMatchesFilter(s) {
  if(!opportunityMatches(s.pipeline_status))return false;
  if (castFilter === "all") return true;
  if (castFilter === "open") return s.status === "open";
  return (s.who || []).indexOf(castFilter) !== -1;
}
function renderCastingRoom() {
  var open = castings.filter(function (s) { return s.status === "open"; }).length;
  el("castCounts").textContent = castings.length + " shows · " + open + " open now · " +
    castingProfiles.filter(function (p) { return p.kind === "profile"; }).length + " profiles · " +
    castingProfiles.filter(function (p) { return p.kind === "tape"; }).length + " audition tapes";
  /* profiles */
  var profBox = el("castProfiles"); profBox.className = "grid2"; profBox.innerHTML = "";
  var profs = castingProfiles.filter(function (p) { return p.kind === "profile"; })
    .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  if (!profs.length) profBox.innerHTML = '<p class="muted">No profiles yet.</p>';
  profs.forEach(function (p) {
    var div = document.createElement("div");
    div.className = "typecard noclick";
    div.innerHTML = '<span class="ph"><span class="sub">' + esc(p.role || "Profile") + '</span><span class="nm">' + esc(p.title) + "</span></span>" +
      '<span class="cb">' +
      (p.body ? '<p class="meta">' + esc(p.body) + "</p>" : "") +
      (p.quote ? '<p class="meta"><i>&ldquo;' + esc(p.quote) + "&rdquo;</i></p>" : "") +
      ((p.best_rooms || []).length ? '<div class="pills">' + p.best_rooms.map(function (r) { return '<span class="pill static">' + esc(r) + "</span>"; }).join("") + "</div>" : "") +
      (isAdmin ? '<div class="row"><span class="mini"><button type="button" class="btn small ghost" data-edit-profile="' + p.id + '">Edit</button></span></div>' : "") +
      "</span>";
    profBox.appendChild(div);universalMenu(div,[["Edit profile",function(){adminCastingMaterial(p,"profile");}],["Delete profile",function(){deleteRecord("casting_profiles",p,"profile");}]]);
    var eb = div.querySelector("[data-edit-profile]");if(eb)eb.remove();
  });
  addAdminAction(profBox,"+ Add profile",function(){adminCastingMaterial(null,"profile");});
  /* credentials */
  var credBox = el("castCredentials"); credBox.className = "grid2"; credBox.innerHTML = "";
  if (!castingCreds.length) credBox.innerHTML = '<p class="muted">No credentials yet.</p>';
  castingCreds.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); }).forEach(function (c) {
    var d = c.details || {};
    var div = document.createElement("div");
    div.className = "typecard";
    var lines = "";
    if (d.music) lines += '<p class="meta">' + esc(d.music) + "</p>";
    if (d.television) lines += '<p class="meta"><b>Television:</b> ' + esc(d.television) + "</p>";
    if (d.music_video) lines += '<p class="meta"><b>Music video:</b> ' + esc(d.music_video) + "</p>";
    if (d.real_estate) lines += '<p class="meta"><b>Real estate:</b> ' + esc(d.real_estate) + "</p>";
    if (d.company) lines += '<p class="meta"><b>Company:</b> ' + esc(d.company) + "</p>";
    if (d.production) lines += '<p class="meta"><b>Production:</b> ' + esc(d.production) + "</p>";
    div.innerHTML = '<span class="ph"><span class="sub">' + esc(c.person === "jaycie" ? "Jaycie J · The Performer" : "Jacob Martinolich · The Social Strategist") + '</span><span class="nm">' + esc(c.name) + "</span></span>" +
      '<span class="cb">' + lines + "</span>";
    div.addEventListener("click", function () { openCredentialDetail(c.id); });
    credBox.appendChild(div);universalMenu(div,[["Edit credit",function(){openCredentialForm(c);}],["Delete",function(){deleteRecord("casting_credentials",c,"casting credentials item");}]] );
  });
  /* pipeline */
  var grid = el("castGrid"); grid.className = "grid2"; grid.innerHTML = "";
  var list = castings.filter(castMatchesFilter)
    .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  if (!castings.length) {
    grid.innerHTML = '<p class="muted">No shows yet.</p>';
  } else if (!list.length) {
    grid.innerHTML = '<p class="muted">Nothing matches that filter.</p>';
  }
  list.forEach(function (s) {
    var row = document.createElement("div");
    row.className = "typecard";
    row.innerHTML = '<span class="ph"><span class="sub">' + esc(s.network || "") + (s.prize ? " · " + esc(s.prize) : "") + '</span><span class="nm">' + esc(s.name) + '</span><span class="castbadge ' + esc(s.status) + '">' + esc(castStatusLabel(s)) + "</span></span>" +
      '<span class="cb">'+fieldRow("Application",opportunityStatusLabel(s.pipeline_status))+fieldRow("Deadline",s.deadline)+'<div class="pills">' + (s.who || []).map(function (w, i) {
        return '<span class="pill static' + (s.hot === w ? " on" : "") + '">' + esc(castWhoLabel(s, i)) + "</span>";
      }).join("") + "</div></span>";
    row.addEventListener("click", function () { openCastingDetail(s.id); });
    grid.appendChild(row);universalMenu(row,[["Edit opportunity",function(){openShowForm(s);}],["Delete",function(){deleteRecord("castings",s,"castings item");}]] );
  });
  /* tapes */
  var tapeBox = el("castTapes"); tapeBox.className = "grid2"; tapeBox.innerHTML = "";
  var tapes = castingProfiles.filter(function (p) { return p.kind === "tape"; })
    .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  if (!tapes.length) tapeBox.innerHTML = '<p class="muted">No audition tapes listed yet.</p>';
  tapes.forEach(function (p) {
    var div = document.createElement("div");
    div.className = "typecard noclick";
    div.innerHTML = '<span class="ph"><span class="sub">Audition tape</span><span class="nm">' + esc(p.title) + "</span></span>" +
      '<span class="cb">' +
      (p.body ? '<p class="meta">' + esc(p.body) + "</p>" : "") +
      (p.reuse ? '<p class="meta"><b>Reuse:</b> ' + esc(p.reuse) + "</p>" : "") +
      (isAdmin ? '<div class="row"><span class="mini"><button type="button" class="btn small ghost" data-edit-profile="' + p.id + '">Edit</button></span></div>' : "") +
      "</span>";
    tapeBox.appendChild(div);universalMenu(div,[["Edit tape",function(){adminCastingMaterial(p,"tape");}],["Delete tape",function(){deleteRecord("casting_profiles",p,"tape");}]]);
    var eb = div.querySelector("[data-edit-profile]");if(eb)eb.remove();
  });
  addAdminAction(tapeBox,"+ Add audition tape",function(){adminCastingMaterial(null,"tape");});
}
el("castFilters").addEventListener("click", function (e) {
  var b = e.target.closest("button[data-f]");
  if (!b) return;
  castFilter = b.getAttribute("data-f");
  el("castFilters").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
  renderCastingRoom();
});
function openCastingDetail(id) {
  var s = castings.find(function (x) { return x.id === id; });
  if (!s) return;
  curShow = s; curCred = null; curCastKind = "show";
  el("castTitle").textContent = s.name;
  el("castMeta").textContent = (s.network || "") + (s.prize ? " · " + esc(s.prize) : "");
  var html = fieldRow("Casting availability", castStatusLabel(s))+fieldRow("Application progress", opportunityStatusLabel(s.pipeline_status))+fieldRow("Deadline",s.deadline)+fieldRow("Project",opportunityProjectTitle(s.project_id));
  html += fieldRow("For", (s.who || []).map(function (w, i) { return castWhoLabel(s, i); }).join(", "));
  html += fieldRow("Angle", (s.angle || "").replace(/<[^>]+>/g, ""));
  (s.facts || []).forEach(function (f) { html += fieldRow(f[0], f[1]); });
  el("castFields").innerHTML = html;
  var links = "";
  if (s.apply_url) links += '<a class="btn" href="' + esc(s.apply_url) + '" target="_blank" rel="noopener">' + esc(s.apply_label || "Apply") + " ↗</a> ";
  if (s.alt_url) links += '<a class="btn ghost" href="' + esc(s.alt_url) + '" target="_blank" rel="noopener">' + esc(s.alt_label || "More") + " ↗</a>";
  el("castLinks").innerHTML = links;
  openOv("castingOverlay");
}
el("castEditBtn").addEventListener("click", function () {
  if (curCastKind === "show" && curShow) openShowForm(curShow);
  else if (curCastKind === "credential" && curCred) openCredentialForm(curCred);
});
el("castDeleteBtn").addEventListener("click", async function () {
  if (curCastKind === "credential") { showError("Credentials are seeded from the credentials pages — edit them there, not by deleting."); return; }
  if (!curShow || !confirm("Delete this show from the pipeline?")) return;
  var res = await db.from("castings").delete().eq("id", curShow.id);
  if (res.error) { showError("Could not delete show: " + res.error.message); return; }
  closeOv("castingOverlay"); curShow = null; curCastKind = null; await loadAll();
});
function openCredentialDetail(id) {
  var c = castingCreds.find(function (x) { return x.id === id; });
  if (!c) return;
  curCred = c; curShow = null; curCastKind = "credential";
  var d = c.details || {};
  el("castTitle").textContent = c.name;
  el("castMeta").textContent = c.person === "jaycie" ? "Jaycie J · The Performer" : "Jacob Martinolich · The Social Strategist";
  var html = "";
  if (d.based) html += fieldRow("Based", d.based);
  if (d.from) html += fieldRow("From", d.from);
  if (d.booking) html += fieldRow("Booking", d.booking);
  if (d.email) html += fieldRow("Email", d.email);
  if (d.instagram) html += fieldRow("Instagram", d.instagram);
  if (d.education) html += fieldRow("Education", d.education);
  if (d.language) html += fieldRow("Language", d.language);
  if (d.music) html += fieldRow("Music", d.music);
  if (d.television) html += fieldRow("Television", d.television);
  if (d.music_video) html += fieldRow("Music video", d.music_video);
  if (d.real_estate) html += fieldRow("Real estate", d.real_estate);
  if (d.company) html += fieldRow("Company", d.company);
  if (d.production) html += fieldRow("Production", d.production);
  if (Array.isArray(d.tv_film)) {
    html += d.tv_film.map(function (t) {
      return fieldRow("Television & film", t.title + " — " + t.network + (t.year ? " · " + t.year : "") + (t.detail ? " — " + t.detail : ""));
    }).join("");
  }
  el("castFields").innerHTML = html;
  el("castLinks").innerHTML = "";
  openOv("castingOverlay");
}
function showFormHtml(s) {
  var who = s ? (s.who || []) : [];
  var whoBox = ["jaycie", "jacob", "together"].map(function (w) {
    return '<label style="display:inline-block;margin-right:14px"><input type="checkbox" name="who" value="' + w + '" style="width:auto"' + (who.indexOf(w) !== -1 ? " checked" : "") + "> " + w + "</label>";
  }).join("");
  var factsText = s && Array.isArray(s.facts) ? s.facts.map(function (f) { return f[0] + ": " + f[1]; }).join("\n") : "";
  return "" +
    '<label>Name</label><input name="name" value="' + esc(s ? s.name : "") + '" required />' +
    '<label>Network</label><input name="network" value="' + esc(s ? s.network : "") + '" placeholder="e.g. CBS · Season 29" />' +
    '<label>Status</label><select name="status">' + ["open", "closed", "watch"].map(function (v) {
      return '<option value="' + v + '"' + (s && s.status === v ? " selected" : "") + ">" + v + "</option>";
    }).join("") + "</select>" +
    opportunityTrackingFields(s,true)+
    '<label>Status label</label><input name="status_label" value="' + esc(s ? s.status_label : "") + '" placeholder="e.g. Open now" />' +
    '<label>Prize</label><input name="prize" value="' + esc(s ? s.prize : "") + '" />' +
    '<label>For</label><div>' + whoBox + "</div>" +
    '<label>Who labels</label><input name="who_label" value="' + esc(s && s.who_label ? s.who_label.join(", ") : "") + '" placeholder="e.g. Jaycie solo, Jacob solo" />' +
    '<label>Angle</label><textarea name="angle">' + esc(s ? (s.angle || "").replace(/<[^>]+>/g, "") : "") + "</textarea>" +
    '<label>Facts (one per line, Label: text)</label><textarea name="facts">' + esc(factsText) + "</textarea>" +
    '<label>Apply link</label><input name="apply_url" value="' + esc(s ? s.apply_url : "") + '" placeholder="https://…" />' +
    '<label>Apply label</label><input name="apply_label" value="' + esc(s ? s.apply_label : "") + '" />' +
    '<label>Second link</label><input name="alt_url" value="' + esc(s ? s.alt_url : "") + '" placeholder="https://… (optional)" />' +
    '<label>Second label</label><input name="alt_label" value="' + esc(s ? s.alt_label : "") + '" />' +
    '<div class="btnrow"><button class="btn" type="submit">Save show</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>';
}
function openShowForm(s) {
  nextEditor={kind:"show",args:[s&&s.id]};
  var form = openForm(s ? "Edit show" : "Add a show", showFormHtml(s));
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var who = [];
    form.querySelectorAll('input[name="who"]:checked').forEach(function (cb) { who.push(cb.value); });
    var facts = formVal(form, "facts").split("\n").map(function (line) {
      var i = line.indexOf(":");
      return i === -1 ? null : [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }).filter(function (f) { return f && f[0] && f[1]; });
    var payload = {
      name: formVal(form, "name"),
      network: formVal(form, "network") || null,
      status: formVal(form, "status") || "open",
      status_label: formVal(form, "status_label") || null,
      pipeline_status:formVal(form,"pipeline_status")||null,deadline:formVal(form,"deadline")||null,project_id:formVal(form,"project_id")||null,
      prize: formVal(form, "prize") || null,
      who: who,
      who_label: formVal(form, "who_label").split(",").map(function (x) { return x.trim(); }).filter(Boolean),
      angle: formVal(form, "angle") || null,
      facts: facts,
      apply_url: formVal(form, "apply_url") || null,
      apply_label: formVal(form, "apply_label") || null,
      alt_url: formVal(form, "alt_url") || null,
      alt_label: formVal(form, "alt_label") || null
    };
    var res = s
      ? await db.from("castings").update(payload).eq("id", s.id)
      : await db.from("castings").insert(Object.assign(payload, { sort_order: castings.length + 1 }));
    if (res.error) { showError("Could not save show: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
    if (s) openCastingDetail(s.id);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addShowBtn").addEventListener("click", function () { openShowForm(null); });
function openProfileForm(p) {
  nextEditor={kind:"profile",args:[p.id]};
  var form = openForm("Edit " + (p.kind === "tape" ? "tape" : "profile"),
    '<label>Title</label><input name="title" value="' + esc(p.title) + '" required />' +
    '<label>Role</label><input name="role" value="' + esc(p.role || "") + '" />' +
    '<label>About</label><textarea name="body">' + esc(p.body || "") + "</textarea>" +
    '<label>Quote</label><textarea name="quote">' + esc(p.quote || "") + "</textarea>" +
    '<label>Best rooms (comma separated)</label><input name="best_rooms" value="' + esc((p.best_rooms || []).join(", ")) + '" />' +
    '<label>Reuse (tapes)</label><textarea name="reuse">' + esc(p.reuse || "") + "</textarea>" +
    '<div class="btnrow"><button class="btn" type="submit">Save</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var payload = {
      title: formVal(form, "title"),
      role: formVal(form, "role") || null,
      body: formVal(form, "body") || null,
      quote: formVal(form, "quote") || null,
      best_rooms: formVal(form, "best_rooms").split(",").map(function (x) { return x.trim(); }).filter(Boolean),
      reuse: formVal(form, "reuse") || null
    };
    var res = await db.from("casting_profiles").update(payload).eq("id", p.id);
    if (res.error) { showError("Could not save profile: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
function openCredentialForm(c) {
  nextEditor={kind:"castingCred",args:[c.id]};
  var d = c.details || {};
  var inner = "";
  if (c.person === "jaycie") {
    var tvText = Array.isArray(d.tv_film) ? d.tv_film.map(function (t) {
      return [t.title, t.network, t.year, t.detail].filter(function (x) { return x !== null && x !== undefined && x !== ""; }).join(" | ");
    }).join("\n") : "";
    inner = '<label>Music</label><textarea name="music">' + esc(d.music || "") + "</textarea>" +
      '<label>Television &amp; film (one per line: Title | Network | Year | Detail)</label><textarea name="tv_film">' + esc(tvText) + "</textarea>";
  } else {
    inner = '<label>Television</label><textarea name="television">' + esc(d.television || "") + "</textarea>" +
      '<label>Music video</label><input name="music_video" value="' + esc(d.music_video || "") + '" />' +
      '<label>Real estate</label><input name="real_estate" value="' + esc(d.real_estate || "") + '" />' +
      '<label>Company</label><input name="company" value="' + esc(d.company || "") + '" />' +
      '<label>Production</label><textarea name="production">' + esc(d.production || "") + "</textarea>";
  }
  var form = openForm("Edit credentials — " + c.name, inner +
    '<div class="btnrow"><button class="btn" type="submit">Save credentials</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var details = Object.assign({}, d);
    if (c.person === "jaycie") {
      details.music = formVal(form, "music") || null;
      details.tv_film = formVal(form, "tv_film").split("\n").map(function (line) {
        var parts = line.split("|").map(function (x) { return x.trim(); });
        if (!parts[0]) return null;
        return { title: parts[0], network: parts[1] || null, year: parts[2] ? parseInt(parts[2], 10) || null : null, detail: parts[3] || null };
      }).filter(Boolean);
    } else {
      details.television = formVal(form, "television") || null;
      details.music_video = formVal(form, "music_video") || null;
      details.real_estate = formVal(form, "real_estate") || null;
      details.company = formVal(form, "company") || null;
      details.production = formVal(form, "production") || null;
    }
    var res = await db.from("casting_credentials").update({ details: details }).eq("id", c.id);
    if (res.error) { showError("Could not save credentials: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
    openCredentialDetail(c.id);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}

/* ---------- resource directory ---------- */
var RES_CATEGORIES = ["Photographers", "Videographers + Film", "Makeup + Beauty", "Media + Podcasts", "Music + Producers", "Fashion + Styling", "Venues + Events", "Dancers + Choreographers", "Other Resources"];
function directoryDefaultCover(cat){var art=["<rect x=\"44\" y=\"77\" width=\"152\" height=\"100\" rx=\"10\"/><path d=\"M75 77l12-23h55l14 23M55 91h26\"/><circle cx=\"121\" cy=\"126\" r=\"39\"/><circle cx=\"121\" cy=\"126\" r=\"29\"/><circle cx=\"121\" cy=\"126\" r=\"18\"/><path d=\"M164 91h17v12h-17z\"/>","<rect x=\"37\" y=\"91\" width=\"120\" height=\"79\" rx=\"5\"/><path d=\"M157 112l45-23v83l-45-23M57 91V65h77v26M72 170l-26 40m75-40 29 40m-54-40v40\"/><circle cx=\"82\" cy=\"130\" r=\"23\"/><circle cx=\"82\" cy=\"130\" r=\"15\"/>","<path d=\"M62 166h28v44H62zM65 166v-43l22-17v60M113 109h22v101h-22zM113 109q-26-34 11-67 37 33 11 67M155 154h49v56h-49zM161 154v-17h37v17\"/><path d=\"M118 53l-6 39m17-39 6 39M164 170h31m-31 7h31\"/>","<rect x=\"95\" y=\"42\" width=\"50\" height=\"105\" rx=\"25\"/><path d=\"M80 111v15a40 40 0 0080 0v-15M120 166v38m-38 0h76M105 66h30m-30 13h30m-30 13h30m-30 13h30\"/><path d=\"M53 73q-30 47 0 94m134-94q30 47 0 94\"/>","<rect x=\"35\" y=\"83\" width=\"170\" height=\"107\" rx=\"5\"/><circle cx=\"83\" cy=\"134\" r=\"34\"/><circle cx=\"83\" cy=\"134\" r=\"24\"/><circle cx=\"83\" cy=\"134\" r=\"7\"/><path d=\"M148 99v72m20-72v72m20-72v72M140 120h16m4 33h16m4-27h16M53 67q0-37 37-37h60q37 0 37 37\"/>","<path d=\"M103 37q17 0 17 14v12l-81 45q-12 8 0 16h162q12-8 0-16l-81-45M77 124l-13 35 25 49h62l25-49-13-35M91 124q29 39 58 0M90 208l13-53m47 53-13-53\"/>","<path d=\"M31 193h178M42 193V75h156v118M42 75l78-39 78 39M63 193V98h114v95M63 98q57 63 114 0M80 193v-50m80 50v-50M106 193v-29h28v29\"/><path d=\"M31 75h178M97 67h46\"/>","<circle cx=\"120\" cy=\"120\" r=\"76\"/><circle cx=\"120\" cy=\"120\" r=\"51\"/><path d=\"M120 35v170M35 120h170M60 60l120 120M60 180 180 60\"/><path d=\"M120 69l13 38 38 13-38 13-13 38-13-38-38-13 38-13z\"/>","<circle cx=\"133\" cy=\"49\" r=\"15\"/><path d=\"M127 65q-17 33-8 62l-34 31-28 48m62-79 41 30 33 43M120 81l-47 13-38-28m85 15 40-25 34-25M119 127l-17 35-17-4\"/><path d=\"M38 208q82-20 166 0\"/>"];var i=RES_CATEGORIES.indexOf(cat);if(i===7)i=8;else if(i===8)i=7;var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="#e8dcc2"/><rect x="10" y="10" width="220" height="220" fill="none" stroke="#9d8050"/><rect x="15" y="15" width="210" height="210" fill="none" stroke="#b8a17a" stroke-width=".5"/><g fill="none" stroke="#493726" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+art[i<0?7:i]+'</g><path d="M25 25h14m-14 0v14m190-14h-14m14 0v14M25 215h14m-14 0v-14m190 14h-14m14 0v-14" stroke="#9d8050" fill="none"/></svg>';return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);}
var directoryCovers={};
function directoryFit(c){return [Math.max(0,Math.min(100,Number(c.x??50))),Math.max(0,Math.min(100,Number(c.y??50))),Math.max(100,Math.min(250,Number(c.zoom??100)))];}
async function loadDirectoryCovers(){var r=await db.from("settings").select("key,value").like("key","directory_cover:%");if(r.error){showError("Could not load directory covers: "+r.error.message);return;}directoryCovers={};(r.data||[]).forEach(function(x){try{directoryCovers[x.key.slice(16)]=JSON.parse(x.value);}catch(_){}});}
function editDirectoryCover(cat,members,url){
 var p=directoryFit(directoryCovers[cat]||{}),next=url||"",form=openForm("Edit "+cat+" cover",'<div class="directory-fit-preview"><img alt="Cover preview"></div><label>Choose existing profile photo</label><select name="existing"><option value="">Keep current image</option>'+members.filter(function(r){return r.photo_url;}).map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>';}).join("")+'</select><label>Upload dedicated cover</label><input type="file" name="cover" accept="image/jpeg,image/png,image/webp"><label>Horizontal <input name="x" type="range" min="0" max="100" value="'+p[0]+'"></label><label>Vertical <input name="y" type="range" min="0" max="100" value="'+p[1]+'"></label><label>Zoom <input name="zoom" type="range" min="100" max="250" value="'+p[2]+'"></label><div class="btnrow"><button class="btn" type="submit">Save cover</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 var img=form.querySelector(".directory-fit-preview img");function paint(){if(next)img.src=next;else img.removeAttribute("src");img.style.objectPosition=form.elements.x.value+"% "+form.elements.y.value+"%";img.style.transformOrigin=img.style.objectPosition;img.style.transform="scale("+Number(form.elements.zoom.value)/100+")";}
 ["x","y","zoom"].forEach(function(k){form.elements[k].oninput=paint;});form.elements.existing.onchange=function(){var r=members.find(function(r){return r.id===form.elements.existing.value;});next=r?r.photo_url:url||"";form.elements.cover.value="";paint();};form.elements.cover.onchange=async function(){try{if(form.elements.cover.files[0]){next=await readEditableImage(form.elements.cover.files[0]);form.elements.existing.value="";paint();}}catch(e){showError(e.message);}};paint();
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};form.onsubmit=async function(e){e.preventDefault();if(form._saving)return;form._saving=true;try{if(form.elements.cover.files[0])next=await readEditableImage(form.elements.cover.files[0]);if(!next)throw Error("Choose a cover image.");var value={url:next,x:Number(form.elements.x.value),y:Number(form.elements.y.value),zoom:Number(form.elements.zoom.value)};var r=await db.from("settings").upsert({key:"directory_cover:"+cat,value:JSON.stringify(value)},{onConflict:"key"}).select("key").single();if(r.error)throw r.error;directoryCovers[cat]=value;closeOv("formOverlay");renderResources();}catch(err){showError(err.message);}finally{form._saving=false;}};
}
var resourceQuery="";
function renderResources() {
  var box=el("resFilters");box.innerHTML="";
  var back=document.createElement("button");back.type="button";back.className="backbtn habitat-local-return";back.textContent="‹ Directory";back.hidden=resFilter==="all"&&!resourceQuery;back.onclick=function(){resFilter="all";resourceQuery="";renderResources();};box.appendChild(back);
  var search=document.createElement("input");search.type="search";search.className="directory-search";search.placeholder="Search the directory";search.setAttribute("aria-label","Search resources");search.value=resourceQuery;box.appendChild(search);
  search.oninput=function(){resourceQuery=search.value;var pos=search.selectionStart;renderResources();var next=el("resFilters").querySelector("input");next.focus();try{next.setSelectionRange(pos,pos);}catch(_){}};
  el("resCounts").textContent=resources.length+" resources";
  var grid=el("resGrid");grid.innerHTML="";
  var categories=Array.from(new Set(RES_CATEGORIES.concat(resources.map(function(r){return r.category;}).filter(Boolean))));
  if(resFilter==="all"&&!resourceQuery.trim()){
    el("resLine").textContent="Explore the directory";
    var entrance=document.createElement("div");entrance.className="directory-entrance";
    categories.forEach(function(cat){var members=resources.filter(function(r){return r.category===cat;});if(!members.length)return;var saved=directoryCovers[cat]||{},cover=members.find(function(r){return r.photo_url;}),url=saved.url||directoryDefaultCover(cat),p=directoryFit(saved);
    var wrap=document.createElement("div"),button=document.createElement("button");wrap.className="directory-cover-wrap";button.type="button";button.className="seccard";button.innerHTML='<span class="ph">'+(url?'<img loading="lazy" src="'+esc(url)+'" alt="" style="object-position:'+p[0]+'% '+p[1]+'%;transform-origin:'+p[0]+'% '+p[1]+'%;transform:scale('+p[2]/100+')" onerror="this.remove()">':'<span class="nocover">'+esc(cat)+'</span>')+'</span><span class="rule" style="display:block"></span><span class="foot"><span class="nm">'+esc(({"Videographers + Film":"Film + Video","Makeup + Beauty":"Beauty","Media + Podcasts":"Media + Podcasts","Music + Producers":"Music + Production","Fashion + Styling":"Fashion + Styling","Venues + Events":"Venues + Events","Other Resources":"Other Resources","Dancers + Choreographers":"Dance + Movement"})[cat]||cat)+'<span style="display:block;font-size:11px;color:#000;font-weight:400;margin-top:4px;letter-spacing:normal">'+members.length+' resources</span></span><span class="disc" aria-hidden="true">&rarr;</span></span>';button.onclick=function(){resFilter=cat;renderResources();};wrap.appendChild(button);universalMenu(wrap,[["Change cover",function(){editDirectoryCover(cat,members,url); }]]);entrance.appendChild(wrap);});grid.appendChild(entrance);return;
  }
  var q=resourceQuery.trim().toLowerCase();
  var list=resources.filter(function(r){return (resFilter==="all"||r.category===resFilter)&&(!q||[r.name,r.profession,r.city,r.state,r.category,r.specialty].filter(Boolean).join(" ").toLowerCase().includes(q));}).sort(function(a,b){return (a.sort_order||0)-(b.sort_order||0);});
  el("resLine").textContent=(resFilter==="all"?"Search results":resFilter)+" · "+list.length+" resources";
  if(!list.length){grid.innerHTML='<p class="muted">No matching resources.</p>';return;}
  var cats = Array.from(new Set(list.map(function(r){return r.category;})));
  cats.forEach(function (cat) {
    var catList = list.filter(function (r) { return r.category === cat; });
    if (!catList.length) return;
    var group = document.createElement("div");
    group.className = "brandlane";
    var head = document.createElement("h3");
    head.className = "font-display";
    head.textContent = cat + " · " + catList.length;
    group.appendChild(head);
    var g = document.createElement("div");
    g.className = "grid2";
    catList.forEach(function (r) {
      var card = document.createElement("div");
      card.className = "vcard resource-entry";
      var initials = (r.name || "?").replace(/^@/, "").split(/[\s._-]+/).slice(0,2).map(function(w){return w.charAt(0).toUpperCase();}).join("") || "?";
      var thumb = '<span class="resource-avatar">' + esc(initials) + '</span>';
      if (r.photo_url) thumb += '<img loading="lazy" decoding="async" src="' + esc(r.photo_url) + '" alt="" onerror="this.remove()">';
      card.innerHTML = '<span class="ph resource-portrait">' + thumb + "</span>" +
        '<span class="cb"><h4>' + esc(r.name) + "</h4>" +
        '<p class="meta">' + esc([r.profession, r.city, r.state].filter(Boolean).join(" · ") || r.category) + "</p></span>";
      card.addEventListener("click", function () { openResourceDetail(r.id); });
      var wrap=document.createElement("div");wrap.appendChild(card);universalMenu(wrap,[["Edit resource",function(){openResourceForm(r);}],["Delete",function(){deleteRecord("resources",r,"resources item");}]] );g.appendChild(wrap);
    });
    group.appendChild(g);
    grid.appendChild(group);
  });
}
function openResourceDetail(id) {
  var r = resources.find(function (x) { return x.id === id; });
  if (!r) return;
  curResource = r;
  el("resTitle").textContent = r.name;
  el("resMeta").textContent = [r.profession, r.city, r.state].filter(Boolean).join(" · ") || r.category;
  el("resFrames").innerHTML = r.photo_url
    ? '<div class="frame"><button type="button" id="resPhotoBtn" aria-label="View this person\'s photo full screen"><img src="' + esc(r.photo_url) + '" alt="Photo for ' + esc(r.name) + '"></button><div class="cap">Photo</div></div>'
    : "";
  var pb = el("resPhotoBtn"); if (pb) pb.addEventListener("click", function () { viewPhoto(r.photo_url); });
  var html = fieldRow("Category", r.category);
  html += fieldRow("Profession", r.profession);
  html += fieldRow("City", [r.city, r.state].filter(Boolean).join(", "));
  html += fieldRow("Relationship", r.relationship);
  html += fieldRow("Specialty", r.specialty);
  html += fieldRow("Priority", r.priority);
  html += fieldRow("Contact", r.contact_url, true);
  html += fieldRow("Notes", r.notes);
  el("resFields").innerHTML = html;
  openOv("resourceOverlay");
}
el("resEditBtn").addEventListener("click", function () { if (curResource) openResourceForm(curResource); });
el("resDeleteBtn").addEventListener("click", async function () {
  if (!curResource || !confirm("Delete this resource?")) return;
  var res = await db.from("resources").delete().eq("id", curResource.id);
  if (res.error) { showError("Could not delete resource: " + res.error.message); return; }
  closeOv("resourceOverlay"); curResource = null; await loadAll();
});
function resourceFormHtml(r) {
  var catOpts = Array.from(new Set(RES_CATEGORIES.concat(resources.map(function(x){return x.category;}).filter(Boolean),r&&r.category?[r.category]:[]))).map(function (c) {
    return '<option value="' + esc(c) + '"' + (r && r.category === c ? " selected" : "") + ">" + esc(c) + "</option>";
  }).join("");
  return "" +
    '<label>Name / handle</label><input name="name" value="' + esc(r ? r.name : "") + '" required />' +
    '<label>Category</label><select name="category">' + catOpts + "</select>" +
    '<label>Profession</label><input name="profession" value="' + esc(r ? r.profession : "") + '" />' +
    '<label>City</label><input name="city" value="' + esc(r ? r.city : "") + '" />' +
    '<label>State / region</label><input name="state" value="' + esc(r ? r.state : "") + '" />' +
    '<label>Relationship</label><input name="relationship" value="' + esc(r ? r.relationship : "") + '" />' +
    '<label>Specialty</label><textarea name="specialty">' + esc(r ? r.specialty : "") + "</textarea>" +
    '<label>Priority</label><input name="priority" value="' + esc(r ? r.priority : "") + '" />' +
    '<label>Contact / URL</label><input name="contact_url" value="' + esc(r ? r.contact_url : "") + '" placeholder="https://…" />' +
    '<label>Notes</label><textarea name="notes">' + esc(r ? r.notes : "") + "</textarea>" +
    '<label>Photo URL</label><input name="photo_url" value="' + esc(r ? r.photo_url : "") + '" placeholder="https://… (optional)" />' +
    '<div class="btnrow"><button class="btn" type="submit">Save resource</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>';
}
function readEditableImage(file){return new Promise(function(resolve,reject){if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5000000){reject(new Error("Choose JPEG, PNG or WebP under 5 MB."));return;}var reader=new FileReader();reader.onload=function(){resolve(reader.result);};reader.onerror=function(){reject(new Error("Could not read image."));};reader.readAsDataURL(file);});}
function openResourceForm(r) {
  nextEditor={kind:"resource",args:[r&&r.id]};
  var form = openForm(r ? "Edit resource" : "Add a resource", resourceFormHtml(r).replace('<div class="btnrow">',(r&&r.photo_url?'<img class="resource-edit-preview" src="'+esc(r.photo_url)+'" alt="Current profile photo">':'')+'<label>Upload resource photo</label><input type="file" name="resource_photo" accept="image/jpeg,image/png,image/webp"><label><input type="checkbox" name="remove_photo"> Remove photo</label><div class="btnrow">'));
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if(form._saving)return;form._saving=true;
    var save=form.querySelector("[data-editor-save]");if(save)save.disabled=true;
    try{
    var payload = {
      name: formVal(form, "name"),
      category: formVal(form, "category") || "Other Resources",
      profession: formVal(form, "profession") || null,
      city: formVal(form, "city") || null,
      state: formVal(form, "state") || null,
      relationship: formVal(form, "relationship") || null,
      specialty: formVal(form, "specialty") || null,
      priority: formVal(form, "priority") || null,
      contact_url: formVal(form, "contact_url") || null,
      notes: formVal(form, "notes") || null,
      photo_url: formVal(form, "photo_url") || null
    };
    var photo=form.elements.resource_photo && form.elements.resource_photo.files[0];
    if(form.elements.remove_photo && form.elements.remove_photo.checked)payload.photo_url=null;
    if(photo){try{payload.photo_url=await readEditableImage(photo);}catch(err){showError(err.message);return;}}
    var res = r
      ? await db.from("resources").update(payload).eq("id", r.id).select("id").single()
      : await db.from("resources").insert(Object.assign(payload, { sort_order: resources.length + 1 })).select("id").single();
    if (res.error) { showError("Could not save resource: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
    if (r) openResourceDetail(r.id);
    }catch(err){showError("Could not save resource: "+err.message);}finally{form._saving=false;if(save)save.disabled=false;}
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addResourceBtn").addEventListener("click", function () { openResourceForm(null); });

/* ---------- press ---------- */
var pressArtwork={};
async function loadPressArtwork(){
 var r=await db.from("settings").select("key,value").like("key","press_artwork:%");
 if(r.error){console.warn(r.error.message);return;}
 pressArtwork={};(r.data||[]).forEach(function(x){try{pressArtwork[x.key.slice("press_artwork:".length)]=JSON.parse(x.value);}catch(_){}});
}
function pressImages(p){var a=pressArtwork[p.id]||{};return ["logo","cover","thumbnail"].map(function(k){return editableArtwork(a[k]);}).join("");}
function pressAssetFields(p){var a=p&&pressArtwork[p.id]||{};return ["logo","cover","thumbnail"].map(function(k){return '<label>'+k.charAt(0).toUpperCase()+k.slice(1)+'</label>'+editableArtwork(a[k])+'<input type="file" name="asset_'+k+'" accept="image/jpeg,image/png,image/webp"><label><input type="checkbox" name="remove_'+k+'"> Remove '+k+'</label>';}).join("");}
var mediaFilter="All";
function mediaCard(p){var a=pressArtwork[p.id]||{},card=document.createElement("article");card.className="media-entry";card.innerHTML='<div class="media-mast">'+(a.logo?editableArtwork(a.logo):'<span>'+esc(p.outlet)+'</span>')+'</div>'+((a.cover||a.thumbnail)?'<div class="media-art">'+editableArtwork(a.cover||a.thumbnail)+'</div>':'')+'<div class="media-copy"><small>'+esc(a.kind||"Feature")+(p.year?" · "+p.year:"")+'</small><h3>'+esc(p.title)+'</h3><span class="media-link">View feature ↗</span></div>';card.onclick=function(){openPressDetail(p.id);};universalMenu(card,[["Edit media",function(){openPressForm(p);}],["Delete",function(){deleteRecord("press",p,"media feature");}]]);return card;}
function renderPress(){var box=el("pressGroups");box.innerHTML="";el("pressCounts").textContent=pressItems.length+" archive entries";var nav=document.createElement("div");nav.className="filters";["All","Article","Interview","Television","Feature"].forEach(function(k){var b=document.createElement("button");b.textContent=k;b.classList.toggle("on",mediaFilter===k);b.type="button";b.setAttribute("aria-pressed",String(mediaFilter===k));b.onclick=function(){mediaFilter=k;renderPress();};nav.appendChild(b);});box.appendChild(nav);var g=document.createElement("div");g.className="media-grid";pressItems.slice().sort(function(a,b){return Number(!!(pressArtwork[b.id]||{}).featured)-Number(!!(pressArtwork[a.id]||{}).featured)||(b.year||0)-(a.year||0);}).filter(function(p){return mediaFilter==="All"||(pressArtwork[p.id]||{}).kind===mediaFilter||mediaFilter==="Feature"&&!(pressArtwork[p.id]||{}).kind;}).forEach(function(p){g.appendChild(mediaCard(p));});if(!g.children.length)g.textContent="No media in this category yet.";box.appendChild(g);}
function mediaDestinations(p){var a=p&&pressArtwork[p.id]||{};return '<label>Additional details</label><textarea name="media_detail">'+esc(a.detail||'')+'</textarea><label>Media type</label><select name="media_kind">'+["Article","Interview","Television","Feature"].map(function(k){return '<option'+((a.kind||"Feature")===k?" selected":"")+'>'+k+'</option>';}).join("")+'</select><label>Associated talent</label><select name="media_person">'+[["","Unassigned"],["jaycie","JAYCIE J"],["jacob","Jacob"],["the-js","The J’s"]].map(function(k){return '<option value="'+k[0]+'"'+((a.person||"")===k[0]?" selected":"")+'>'+k[1]+'</option>';}).join("")+'</select>'+["dossier","credentials","featured"].map(function(k){return '<label><input type="checkbox" name="media_'+k+'"'+(a[k]?" checked":"")+'> '+k.charAt(0).toUpperCase()+k.slice(1)+'</label>';}).join("");}
function legacyMediaVisible(p){return !pressItems.some(function(x){return (pressArtwork[x.id]||{}).person==="jaycie"&&((p.url&&x.url===p.url)||x.title===p.title);});}
function curatedMedia(node,dest,person){var list=pressItems.filter(function(p){var a=pressArtwork[p.id]||{};return a[dest]&&a.person===person&&(dest!=="credentials"||representationMode!=="Casting"||/^(Television|Film|Screen)$/i.test(a.kind||""));});if(!list.length)return;var section=document.createElement("section");section.className="media-curated";section.innerHTML='<h3 class="font-display">Selected media</h3>';list.forEach(function(p){var a=pressArtwork[p.id]||{},d=document.createElement("div");d.className="media-curated-item";d.innerHTML=(a.logo?editableArtwork(a.logo):'')+'<strong>'+esc(p.outlet)+'</strong><p>'+esc(p.title)+'</p>'+(a.detail?'<p>'+esc(a.detail)+'</p>':'')+(p.url&&/^https?:\/\//i.test(p.url)?'<a href="'+esc(p.url)+'" target="_blank" rel="noopener">View feature ↗</a>':'');section.appendChild(d);});node.appendChild(section);}
function openPressDetail(id) {
  var p = pressItems.find(function (x) { return x.id === id; });
  if (!p) return;
  curPress = p;
  el("pressTitle").textContent = p.outlet;
  el("pressMeta").textContent = p.title + (p.year ? " · " + p.year : "");
  el("pressFields").innerHTML = pressImages(p) + fieldRow("Outlet", p.outlet) + fieldRow("Title", p.title) + fieldRow("Year", p.year ? String(p.year) : null) + fieldRow("Link", p.url, true);
  el("pressLinks").innerHTML = p.url
    ? '<a class="btn" href="' + esc(p.url) + '" target="_blank" rel="noopener">Read / watch ↗</a>'
    : "";
  openOv("pressOverlay");
}
el("pressEditBtn").addEventListener("click", function () { if (curPress) openPressForm(curPress); });
el("pressDeleteBtn").addEventListener("click", async function () {
  if (!curPress || !confirm("Delete this press item?")) return;
  var res = await db.from("press").delete().eq("id", curPress.id);
  if (res.error) { showError("Could not delete press: " + res.error.message); return; }
  closeOv("pressOverlay"); curPress = null; await loadAll();
});
function openPressForm(p) {
  nextEditor={kind:"press",args:[p&&p.id]};
  var form = openForm(p ? "Edit press" : "Add press",
    '<label>Outlet</label><input name="outlet" value="' + esc(p ? p.outlet : "") + '" required />' +
    '<label>Title</label><input name="title" value="' + esc(p ? p.title : "") + '" required />' +
    '<label>Year</label><input name="year" inputmode="numeric" value="' + esc(p && p.year ? String(p.year) : "") + '" placeholder="e.g. 2024" />' +
    '<label>Link</label><input name="url" value="' + esc(p ? p.url : "") + '" placeholder="https://… (only if verified)" />' +
    mediaDestinations(p) + pressAssetFields(p) + '<div class="btnrow"><button class="btn" type="submit">Save press</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var yearRaw = formVal(form, "year");
    var payload = {
      outlet: formVal(form, "outlet"),
      title: formVal(form, "title"),
      year: yearRaw ? parseInt(yearRaw, 10) || null : null,
      url: formVal(form, "url") || null
    };
    var assets=Object.assign({},p&&pressArtwork[p.id]||{});assets.detail=formVal(form,"media_detail");assets.kind=formVal(form,"media_kind");assets.person=formVal(form,"media_person");["dossier","credentials","featured"].forEach(function(k){assets[k]=form.elements["media_"+k].checked;});try{for(var k of ["logo","cover","thumbnail"]){var f=form.elements["asset_"+k].files[0];if(f)assets[k]=await readEditableImage(f);else if(form.elements["remove_"+k].checked)delete assets[k];}}catch(err){showError(err.message);return;}
    var res = p
      ? await db.from("press").update(payload).eq("id", p.id).select("id").single()
      : await db.from("press").insert(Object.assign(payload, { sort_order: pressItems.length + 1 })).select("id").single();
    if (res.error) { showError("Could not save press: " + res.error.message); return; }
    var ar=await db.from("settings").upsert({key:"press_artwork:"+res.data.id,value:JSON.stringify(assets)});if(ar.error){showError("Press text saved, artwork failed: "+ar.error.message);return;}
    await loadPressArtwork();
    closeOv("formOverlay");
    await loadAll();
    if (p) openPressDetail(p.id);
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}
el("addPressBtn").addEventListener("click", function () { openPressForm(null); });

/* ---------- dossier ---------- */
/* The Dossier tab keeps the sendable Representation Dossier's own look:
   light cream, gold #b9974f, Playfair headings, Jost labels, accordion
   sections with a cover on top. The master dossier is Jaycie-only and
   never loads here. Venue photos use the Venue Photos Upload model:
   one photo + one short description per venue, tap a venue to open it. */
var originalDossierLogos={"Medicube":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAA2AGADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6fooooAKKKKACiiigAooooAKKKKACiiigAoorj/iHf6jFJ4e0nSb1tPl1jUPssl5GivJFGsTyNsDAjcdgGSDjJoA6+ivFbq68X2dj41vP+EvuZT4TfbbxtaQ7btREsx+0YXLEhtmV24xnrVLVPGPibXdZ1pdC1K8sLvTpgkdsIoo7G0iCK3nXk0oO4PlsKvOBx60Ae7OyorM5AVQST6AVmaR4g0rWGjXTL2O5MltHeJsB+aFyQr8joSp9+K89judX8Tv4nudQ8Vy6Ha6LI1s1tpwiVcLErmaR5FYlXLEr0G0Dqa4vw/r+q+G/DUL2k5gkj8LaQiG4y0VqZrh0adkPHyqwJ+gzxQB9FVU1fUrPR9Onv9TuEtrOBd0kr5woyBk49yK8x8XnWvBuhX9zD45ub9vJhnMN6sJmQfaI1eZCoGItrMCCCBkYIqv+0Dqd01k2l2NyTaz6NfXdzDFhsqjwbJD3AGXweh560Aew1i+Ltcj8PaR9unkgiiE0cbyT7tiBjjJ28muA17VdY8CzaXd2niG78UWmoxzlbK7ETSNsgeVZYnjUHb8oDdRhvWs3wLq3iHxDq2i3curnUdDvQTdnVYIYba5fbu2WMW3zG2HPzNwQp60n5F03GM05q6Oo+HfxFXxdfi1ZLOKfErNDEzs6qhUK+SMYbPTqK9Erk/CPgex8MTK9lcSyqplYCSNAcyEZ+YAEgY4FdZSje3vHTjpYeVVvDK0QqtdWNrdz2k1zbxyzWkhlgd1yYnKlSy+hwSPxqzRVHGZ8ujabLDqUUljbtHqRJvFKcXHyhPn9flAH0FZer+BfC+sX8N7qehWNzcwqqK7x9VX7oYZwwHbcDXSUUAc5rfgjwzrmoxX+r6HY3d3GFUSSR9VX7oYDhgOwbOK05dF0ya5uZ5rC2klurcWk7PGD5kIziNgeCvzHj3rQooA5zQ/A/hnQku00rQ7G3W7j8qf93u8yP+4d2fl/2entUnh3wd4e8OC5GiaRaWf2ldkxRcl1/uksT8v+z09q36KAOd8P+CvDfh6+lvNE0WysrmVShkjTkKTkquSdq+wwKTSfBHhnR9XfVNM0Sxtr9t375I+V3fe2joue+0CujooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP/Z","Black Girl Vitamins":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCAAnAGADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6V+M3xX8V/Dv4q/DLw9o9lpE+m+LdaTTLqW5WQzQjem4phgvKv1OcHsa9ozwa+X/2q4zN8a/gBCsskRfxbt8yIgOmTDypIODWD4+0m/8Agt+2x8MbzwLreuNp3jW7ksNY0i81Ge8jmIZA0v712IOJd2exj4wCRQB6p8Ifi34r8dfHP4neCPENhpFvb+EbqC1tpLBZN028yZZy7Hsq8ADHPWva818h/CRZ2/aN/ahFr4gTw9N9oi2au6qy2J8ub98QxAIT73JxxXK/Ea+Flp3wE8Y+FNf1PUNXuNet9Lk8WFWtG16HIDu8W7LoxBwXHIJ6hskA+5s143+0v8VvE/wc+DI8ZeF7HSbycXsVnJHqIkKgSkgMoQjJBHQmuN0vxZdeOv8Agor4j8C+IrlxoXhTREn0zSHYiG4uX8kvcSJ0kZVlIXdkKOQAea4D9pvwFqnw7/Yn1rSNU8a33iYXXi6HULdruMJ9iillJWBACfkU5IxgcnAA4oA+zbKZ7jTbeeTG+SJXOBxkgGrGa8C+Hfjzwz8Qv2hvEHhfW/D17pHiXwfDFHY215OR9rtnRC1z5aNtY7tmM7tqupGCzCvP57D4g6tpHx/i1+z1zVvEc975XhS70vzJESJciBLSVDtiaN8GQAqynJfvQB7z8XPGHxD8H6BpF38O/h6/jG7udSitru3Wfyvs8DZ3SfngZ6LnJ4r0MHjkYr4z/aB0jxT4C/ZA8Bfb9a1Sz8UT67p8WuS2WqXGy6mkiPnB/nIcExr/ALOQSAATXVfH651iH9sr4I6bp2varZ2mqXlwl3aw3sqwSBAMN5YO3eFZgGx1x6UAd9+0v8VvFHwc+Da+MfC9hpN5N9uis5I9RWQhRLkBlCEZII6E169ZyvPp8E743PGrHHTJANfFv7TPwq0z4UfsY61pela/r2q2+o+K7XUANXuzcNb72I8tCedox1OSTyTmvs/TP+QNaf8AXFP/AEEUAcN8Tfg74b+Kuo+Hb7XtR1mxuPD1w95p82lXIgeKdtm2TcVOSuwEDpnqD0q/F8NtEn+I+n+PNeuLjWtf0yzaysLi62Klor/6x440AUSP0Z+uBgYHFdpXzQPHHi/wF+30PAnjDxPf3ng7xTpj3GgLcOipaXCjLxbgoLfckA3Ekb46AJPif4e+HfwU07xd4u1DQPGPilfiPex6XrNlYbJQPMVxuUBVMYAZgMHJJUVr/wDDLnw8t/h34c8M3PirxgsOgapHqGj3txqiieyk3fLDFlNiqSRwF3Zxg9q5/wDaT8UePfhl+znpniHwt411azv73XooJ3nWKZ/InLssQZkJTYoVQRycHOSc1k/tL6Tql5+1H8ELSLxj4gtLbVtXdBa20saxWjwqhE8SlCDKfMb5pN+BgADnIB6r4/8A2efB/jrx1pnjqHWfEXhnxVp8Qt01zQr0Q3EsYGAshZWD8EjJGcHByMCrvi/4FeE/HXwnj8AeI9X8RXdj9pjvJ7170PeXUqfdaSVlP5AAAAAAAYqjrVt4u8O+MvDGgX3jyOTwfc2txBdXF9dFNcv71jmJYPJjUMFXsgBwCTnANeb/AAM8eePtW8FfGjRNU8X6jfzeEtVurTSNWvoY3uo0RJGUSArtcgxj7w/iI9MAHrOp/BDwlf8Axg0L4ox6hrFh4m0i0Fkl1ZTpGt3EARtnTYRJwxHbjHoMfOPwx+EmgfEHw1rms+Ffjf8AETwLZ/2ver/wjEWtBH01xM+fOQ4IZzmTHowBZjknLuvHvxi1P/gnhZfHNfi1rdprmn3LSvb29vbrFd7r3ysSfJkgBhgDC4GCpzmux+IfiPx34U+K3wU8eQ+MZriLxlqFpZalopsbdLVUlSJj5ZCeZ/y0blmYggEEAYoAqeGrS5+JL6J+zn8aU8c6rf6dPN4hsfE8cawJc28Usi2rTO6s2TGSeecsqnJr6J8V/CLw74x+JPhTxzq+o6qureF2eTTzBLGke5wAxkUod2cDuPavOL7xz41tf+CjOmfDw+JbiTwvN4am1MaZ5MSqsvK8sF3MBtyMngk1g+CNb+JvxD/aI+Mvw9uvijq+mWGiS28GnXFlaWyzWyvvb5cx7c9AWILEAYKnmgD2z4p/Cvw58X/AQ8I+KrnUYtNFxHdH7BKsTs8ZyvzFW45PSuztIBa2MNqJXl8pAm98bmwMZOAB+lfHvw9+K/xo1b9gzxX4g025vPE3i3Q9bl0xLtIVe6e1SSIyOFCnfIqPJg4JHBw2OfUfgp8YfBvxZ8c3F74S8YazFJb6Z5d/4Q1lSJbeUSLi5RmyW/iRsMRkqcKTyAe71518T/hBoPxQ1vwbqmqzNBP4Y1iPVImRcmZAPmgJyMKzLGSf9j3oooAqfHX4Qn40/Dqz8JNr/wDYsUGow6ibhbbz2Zog2E27lAB3dc9qpfFz4N6n8R/EPgfxVo3iyHQPEPhG8e7tZpLH7Xby7woZWjLqf4Bg7u5+oKKAKfi74JeJvEPxh8F/EvT/AIlSabrvh61lspy2lpNBcxy58zZEXAiYhiuctxt6leWeBPgLe+BL/wCJAs/GhvdP8Y3U14tvPYqJLWWVGVi8gb94BuOAAvSiigDIh/ZlaL9jSX9n7/hM1NtJJn+2PsHzhftAnx5XmYzkbfvdPetrxt8CLjxlafDKN/FMVm/gW7gvYyLIuL1olRQrfvBsBEYzjJ5NFFAGlefBya7/AGrLH41HxCiS2ukNo/8AZYtSVZGLEv5m/Ib5um3HFHgT4O3Hgj42ePfiIniKK9k8XSRyvZG0Ma2rRghQH3neDnnIHtRRQBj/AA3+BOvfC74dXfhzw74+U3MviE6+t3Jp5CNu2iS2kjEnzRsqkbgQQTnsK6vS/hRpdv8AH+8+Lt2trHrE2lLpKwWUPlpt373mkY8ySNhVBOMKoHPWiigD/9k="};
function brandLogoFor(name) {
  var b = brands.find(function (x) { return String(x.name).trim().toLowerCase() === String(name).trim().toLowerCase(); });
  if (b && b.logo_data_uri) return '<img src="' + esc(b.logo_data_uri) + '" alt="' + esc(name) + '">';
  if(!b&&originalDossierLogos[name])return '<img loading="lazy" src="'+esc(originalDossierLogos[name])+'" alt="'+esc(name)+'">';
  return '<span class="blogo-name">' + esc(name) + "</span>";
}
function dossierSecHead(title, sub) {
  return '<div class="dossier-cover"><span class="dossier-icon" aria-hidden="true">&#10022;</span><h3 class="font-display">' + esc(title) + "</h3>" +
    (sub ? '<p class="dossier-tag">' + esc(sub) + "</p>" : "") + "</div>";
}
function editableArtwork(src){return src&&/^data:image\/(jpeg|png|webp);base64,/.test(src)?'<img style="display:block;width:100%;max-height:240px;object-fit:contain;margin:10px 0" src="'+esc(src)+'" alt="Artwork">':"";}
async function deleteRecord(table,record,label,fromEditor){if(!isAdmin||!record||!record.id||!confirm("Delete "+label+"? This cannot be undone."))return false;try{var r=await db.from(table).delete().eq("id",record.id).select("id");if(r.error||!r.data||!r.data.length)throw Error(r.error?r.error.message:"No record deleted");if(fromEditor)closeOv("formOverlay");await loadAll();return true;}catch(e){showError("Could not delete: "+e.message);return false;}}

// Admin editors use the existing form overlay and quiet three-dot menus.
function adminFields(table,record,fields,defaults,after){
 if(!isAdmin)return;
 var row=Object.assign({},defaults||{},record||{});
 var html=fields.map(function(f){var k=f[0],label=f[1],kind=f[2]||"text",v=row[k],req=f[3]?" required":"";
 if(kind==="image")return '<label>'+esc(label)+'</label>'+editableArtwork(v)+'<input type="file" name="file_'+k+'" accept="image/jpeg,image/png,image/webp"><label>Image URL</label><input name="'+k+'" value="'+esc(v&&/^https?:/i.test(v)?v:"")+'"><label><input type="checkbox" name="remove_'+k+'"> Remove image</label>';
 if(kind==="bool")return '<label><input type="checkbox" name="'+k+'"'+(v?" checked":"")+'> '+esc(label)+'</label>';
 if(Array.isArray(f[4]))return '<label>'+esc(label)+'</label><select name="'+k+'">'+f[4].map(function(x){return '<option value="'+esc(x)+'"'+(x===v?' selected':'')+'>'+esc(x)+'</option>';}).join("")+'</select>';
 if(kind==="lines")v=(v||[]).map(function(x){return typeof x==="object"?x.text:x;}).join("\n");
 if(kind==="json")v=JSON.stringify(v||{},null,2);
 return '<label>'+esc(label)+'</label>'+(/^(long|lines|json)$/.test(kind)?'<textarea name="'+k+'"'+req+'>'+esc(v==null?"":String(v))+'</textarea>':'<input name="'+k+'" type="'+(kind==="number"?"number":"text")+'" value="'+esc(v==null?"":String(v))+'"'+req+'>');
 }).join("");
 var form=openForm(record?"Edit "+(row.name||row.title||row.look_name||"content"):"Add content",html+'<div class="btnrow"><button class="btn" type="submit">Save changes</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 if(record&&record.id&&table!=="sections"){var del=document.createElement("button");del.type="button";del.className="btn small danger";del.textContent="Delete record";del.onclick=async function(){if(form._saving)return;form._saving=true;try{if(await deleteRecord(table,record,row.title||row.name||row.look_name||"record",true)){if(after&&table!=="shoots")after();}}finally{form._saving=false;}};form.querySelector(".btnrow").appendChild(del);}
 form.onsubmit=async function(e){e.preventDefault();if(!isAdmin||form._saving)return;form._saving=true;try{var patch=Object.assign({},defaults||{});
 for(var f of fields){var k=f[0],kind=f[2]||"text",v=formVal(form,k);
 if(kind==="image"){var file=form.elements["file_"+k].files[0];if(file)patch[k]=await readEditableImage(file);else if(form.elements["remove_"+k].checked)patch[k]=null;else if(v){if(!/^https?:\/\//i.test(v))throw Error("Enter a valid image URL");patch[k]=v;}else if(!record)patch[k]=null;}
 else if(kind==="bool")patch[k]=form.elements[k].checked;
 else if(kind==="number"){if(!Number.isInteger(Number(v)))throw Error("Enter a whole number");patch[k]=Number(v);}
 else if(kind==="json")patch[k]=JSON.parse(v);
 else if(kind==="lines"){var existing=row[k]||[];patch[k]=v.split("\n").map(function(x){return x.trim();}).filter(Boolean).map(function(x){return existing.find(function(y){return (typeof y==="object"?y.text:y)===x;})||x;});}
 else patch[k]=v||null;
 }
 var res=await (record?db.from(table).update(patch).eq("id",record.id):db.from(table).insert(patch)).select("id");if(res.error||!res.data||!res.data.length)throw Error(res.error?res.error.message:"No record saved");
 closeOv("formOverlay");await loadAll();if(after)after();
 }catch(err){showError(err.message||String(err));}finally{form._saving=false;}};
}
function addAdminAction(root,label,fn){if(!isAdmin)return;var b=document.createElement("button");b.type="button";b.className="btn small ghost";if(!/^(Open |\+ New project|\+ Add .* entry|\+ Link equipment|\+ Add opportunity|\+ Add audition tape)/i.test(label))b.dataset.buildOnly="";b.textContent=label;b.onclick=fn;root.appendChild(b);}
function adminSection(s){adminFields("sections",s,[["label","Section title","text",true],["sort_order","Display order","number"],["cover_url","Cover image","image"]],s?{}:{name:"section-"+Date.now(),sort_order:sections.length},null);}
function adminVenue(v){adminFields("dossier_venues",v,[["name","Venue name","text",true],["city","City"],["event","Event"],["event_date","Date"],["description","Description","long"],["photo_url","Photo","image"],["sort_order","Display order","number"]],v?{}:{sort_order:dossierVenues.length},null);}
function adminLook(shoot,f){adminFields("shoot_frames",f,[["look_name","Look name","text",true],["notes","Notes","long"],["checklist","Checklist (one item per line)","lines"],["look_order","Display order","number"],["shot","Shot","bool"],["posted","Posted","bool"]],f?{}:{shoot_id:shoot.id,look_order:shootFrames(shoot.id).length+1},function(){openShoot(shoot);});}
function adminBoard(dept){adminFields("board_covers",covers[dept]||null,[["cover_data_uri","Board cover","image"],["banner_data_uri","Board banner","image"]],covers[dept]?{}:{dept:dept},null);}
function adminCastingMaterial(p,kind){adminFields("casting_profiles",p,[["title","Title","text",true],["person","Associated person"],["role","Role"],["body","About","long"],["quote","Quote","long"],["best_rooms","Best rooms (one per line)","lines"],["reuse","Reuse notes","long"],["sort_order","Display order","number"]],p?{}:{kind:kind,person:"jaycie",sort_order:castingProfiles.length},null);}
function adminHeadshots(s){adminFields("shoots",s,[["details","Call sheet details","json"]],{},function(){openShoot(s);});}

function universalMenu(node,actions){
 if(!isAdmin)return;
 var menu=node.querySelector(":scope > .quiet-edit");
 if(!menu){menu=document.createElement("details");menu.className="quiet-edit";var t=document.createElement("summary");t.textContent="⋯";t.setAttribute("aria-label","Edit content");menu.addEventListener("click",function(e){e.stopPropagation();});menu.appendChild(t);node.appendChild(menu);}
 actions.forEach(function(a){var b=document.createElement("button");b.type="button";b.className="btn small ghost";b.textContent=a[0];b.onclick=function(e){e.stopPropagation();menu.open=false;a[1]();};menu.appendChild(b);});
}
function editStructuredRecord(table,record,field){
 var original=record[field]||{},draft=JSON.parse(JSON.stringify(original)),fields=[];
 function walk(v,path,label){if(v!==null&&typeof v==="object"){return Object.keys(v).map(function(k){return walk(v[k],path.concat(k),label+" / "+(Array.isArray(v)?Number(k)+1:k.replace(/_/g," ")));}).join("");}
 var i=fields.push({path:path,value:v})-1,asset=typeof v==="string"&&/^data:image\//.test(v)||/image|artwork|thumbnail|logo|photo|cover_image/i.test(String(path[path.length-1]));
 return '<label>'+esc(label)+'</label>'+(asset?editableArtwork(v)+'<input type="file" name="file_'+i+'" accept="image/jpeg,image/png,image/webp"><label><input type="checkbox" name="remove_'+i+'"> Remove image</label>':'<textarea name="value_'+i+'" rows="2">'+esc(v==null?"":String(v))+'</textarea>');}
 if(table==='dossier_sections'&&record.section_key==='snapshot'){['based','from','booking','instagram','instagram_url'].forEach(function(k){delete draft[k];});}
 var html='<label>Title</label><input name="record_title" value="'+esc(record.title||"")+'"><label>Subtitle</label><input name="record_subtitle" value="'+esc(record.subtitle||"")+'"><label>Display order</label><input type="number" name="record_order" value="'+esc(record.sort_order||0)+'">'+walk(draft,[],"Content");
 var form=openForm("Edit content",html+'<div class="btnrow"><button class="btn" type="submit">Save changes</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();try{for(var i=0;i<fields.length;i++){var f=fields[i],p=draft;for(var k=0;k<f.path.length-1;k++)p=p[f.path[k]];var key=f.path[f.path.length-1],input=form.elements["value_"+i],file=form.elements["file_"+i];if(file){if(file.files[0])p[key]=await readEditableImage(file.files[0]);else if(form.elements["remove_"+i].checked)p[key]=null;}else if(input){var v=input.value;if(typeof f.value==="number"){if(!Number.isFinite(Number(v)))throw Error("Enter a valid number");v=Number(v);}else if(typeof f.value==="boolean"){if(!/^(true|false)$/.test(v))throw Error("Enter true or false");v=v==="true";}else if(f.value===null&&!v)v=null;p[key]=v;}}
 var patch={title:formVal(form,"record_title"),subtitle:formVal(form,"record_subtitle")||null,sort_order:Number(formVal(form,"record_order"))||0};patch[field]=draft;var r=await db.from(table).update(patch).eq("id",record.id).select("id");if(r.error||!r.data||!r.data.length)throw Error(r.error?r.error.message:"No record updated");closeOv("formOverlay");await loadAll();}catch(err){showError(err.message);}};
}
function attachArtworkEditor(node,table,record,key,label){
 if(!isAdmin)return;
 var button=document.createElement("button");button.type="button";button.className="btn small ghost";button.textContent="Edit "+label;
 var menu=node.querySelector(":scope > .quiet-edit");if(!menu){menu=document.createElement("details");menu.className="quiet-edit";var toggle=document.createElement("summary");toggle.textContent="⋯";toggle.setAttribute("aria-label","Edit content");menu.append(toggle);node.appendChild(menu);}menu.appendChild(button);
 button.onclick=function(e){e.stopPropagation();menu.open=false;var body=record.body||{};
 var form=openForm("Edit "+label,editableArtwork(body[key])+'<label>Upload image</label><input type="file" name="artwork" accept="image/jpeg,image/png,image/webp"><label><input type="checkbox" name="remove_artwork"> Remove image</label><div class="btnrow"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
 form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();var file=form.elements.artwork.files[0],next=Object.assign({},body);try{if(file)next[key]=await readEditableImage(file);else if(form.elements.remove_artwork.checked)next[key]=null;else return;}catch(err){showError(err.message);return;}
 var res=await db.from(table).update({body:next}).eq("id",record.id).select("id");if(res.error||!res.data||!res.data.length){showError("Could not save artwork: "+(res.error?res.error.message:"No record updated"));return;}closeOv("formOverlay");await loadAll();};
 };
}
function renderDossier() {
  if(activeTab()==="dossier"&&el("dossierSections").parentNode!==el("tab-dossier"))el("tab-dossier").appendChild(el("dossierSections"));
  var box = el("dossierSections"); box.innerHTML = "";
  var venues = dossierVenues.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  el("dossierCounts").textContent = dossierSections.length + " sections · " + venues.length + " venues · " +
    venues.filter(function (v) { return v.photo_url; }).length + " with photos";
  if (!dossierSections.length) {
    box.innerHTML = '<p class="muted">No dossier yet.</p>';
    return;
  }
  dossierSections.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); }).forEach(function (s) {
    var d = s.body || {};
    var div = document.createElement("div");
    div.className = "dossier-sec";
    var html = dossierSecHead(s.section_key === "press_brands" ? "Brands" : s.title, s.subtitle);
    html += '<div class="dossier-body">' + editableArtwork(d.section_artwork);
    if (s.section_key === "snapshot") {
      var identity=credentialPages.find(function(p){return p.person==="jaycie";});
      d=Object.assign({},d,identity&&identity.details&&identity.details.facts||{});
      html += '<p class="dossier-facts">' +
        (d.based ? "<b>Based</b> " + esc(d.based) + "<br>" : "") +
        (d.from ? "<b>From</b> " + esc(d.from) + "<br>" : "") +
        (d.booking ? '<b>Booking</b> <a href="mailto:' + esc(d.booking) + '">' + esc(d.booking) + "</a><br>" : "") +
        (d.instagram ? '<b>Instagram</b> <a href="' + esc(d.instagram_url || "") + '" target="_blank" rel="noopener">' + esc(d.instagram) + "</a>" : "") + "</p>";
      (d.bio || []).forEach(function (p) { html += '<p class="dossier-p">' + esc(p) + "</p>"; });
      if (d.bio_note) html += '<p class="muted">' + esc(d.bio_note) + "</p>";
      if (d.quote) html += '<blockquote class="dossier-quote">&ldquo;' + esc(d.quote) + "&rdquo;<cite>&mdash; " + esc(d.quote_source || "") + "</cite></blockquote>";
      if (d.book) html += '<p class="dossier-p"><b>Book:</b> ' + esc(d.book.title) + " &mdash; " + esc(d.book.subtitle) +
        (d.book.url ? ' <a href="' + esc(d.book.url) + '" target="_blank" rel="noopener">View on Amazon ↗</a>' : "") + "</p>";
    } else if (s.section_key === "watch") {
      html += '<div class="visual-grid video-grid" role="region" aria-label="Music video reel" tabindex="0">' + (d.videos || []).map(function (v) {
        var id = "";
        try { var u = new URL(v.url); id = u.hostname === "youtu.be" ? u.pathname.split("/")[1] : u.searchParams.get("v") || ""; } catch (e) {}
        var thumb = /^[A-Za-z0-9_-]{11}$/.test(id) ? '<img loading="lazy" src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="">' : '<span class="visual-monogram">▶</span>';
        return '<a class="visual-card" href="' + esc(v.url) + '" target="_blank" rel="noopener"><span class="visual-thumb">' + thumb + '<span class="visual-play">▶</span></span><strong>' + esc(v.title) + '</strong><small>Watch ↗</small></a>';
      }).join("") + '</div>';
    } else if (s.section_key === "now_playing") {
      if (d.featured) {
        html += '<p class="dossier-p"><b>Featured:</b> ' + esc(d.featured.title) + " — " + esc(d.featured.artist || "") + "</p>" +
          '<p class="dossier-links">' +
          (d.featured.video_url ? '<a class="btn small" href="' + esc(d.featured.video_url) + '" target="_blank" rel="noopener">Watch ↗</a> ' : "") +
          (d.featured.spotify_url ? '<a class="btn small ghost" href="' + esc(d.featured.spotify_url) + '" target="_blank" rel="noopener">Spotify ↗</a>' : "") + "</p>";
      }
      html += '<div class="visual-grid track-grid">' + (d.tracks || []).map(function (t, i) {
        var art = t.artwork && /^data:image\/(jpeg|png|webp);base64,/.test(t.artwork) ? '<img loading="lazy" src="' + esc(t.artwork) + '" alt="">' : '<span class="visual-monogram">' + esc(String(t.title || "J").slice(0, 1)) + '</span>';
        var inner = '<span class="visual-thumb square">' + art + '<span class="visual-number">' + String(i + 1).padStart(2, "0") + '</span></span><strong>' + esc(t.title) + '</strong><small>' + esc(t.duration || "JAYCIE J") + '</small>';
        return t.url ? '<a class="visual-card" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + inner + '</a>' : '<div class="visual-card">' + inner + '</div>';
      }).join("") + '</div>';
    } else if (s.section_key === "highlights") {
      html += '<div class="visual-grid highlight-grid">' + (d.rows || []).map(function (r) {
        return '<div class="highlight-tile"><span>' + esc(r.label) + '</span><strong>' + esc(r.text) + '</strong></div>';
      }).join("") + '</div>';
    } else if (s.section_key === "venues") {
      if (d.note) html += '<p class="dossier-p">' + esc(d.note) + "</p>";
      html += '<div class="performance-map" id="performanceMap" aria-label="Map of performance venues"></div>';
      html += '<div class="venue-detail" id="venueDetail"></div>';
      html += '<div class="visual-grid venue-grid" id="venueList"></div>';
    } else if (s.section_key === "acting") {
      if (d.video) html += '<a class="dossier-link" href="' + esc(d.video.url) + '" target="_blank" rel="noopener"><span class="play">&#9654;</span> ' + esc(d.video.title) + " — " + esc(d.video.label) + " ↗</a>";
      if ((d.auditions || []).length) html += '<h4 class="dossier-h4">Auditions</h4><ul class="dossier-ul">' + d.auditions.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul>";
      if ((d.background || []).length) html += '<h4 class="dossier-h4">Background</h4><ul class="dossier-ul">' + d.background.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul>";
    } else if (s.section_key === "press_brands") {
      html += '<div class="brandstrip">' + (d.brands || []).map(function (n) { return '<span class="blogo">' + brandLogoFor(n) + "</span>"; }).join("") + "</div>";
      if (d.footnote) html += '<p class="muted">' + esc(d.footnote) + "</p>";
    } else if (s.section_key === "testimonials") {
      if (d.quote_note) html += '<p class="muted">' + esc(d.quote_note) + "</p>";
      (d.quotes || []).forEach(function (q) {
        html += '<blockquote class="dossier-quote">&ldquo;' + esc(q.text) + "&rdquo;<cite>&mdash; " + esc(q.name) + (q.role ? ", " + esc(q.role) : "") + "</cite></blockquote>";
      });
    } else if (s.section_key === "audience") {
      html += '<div class="aud-strip">' +
        '<div><div class="aud-n">' + (d.instagram || 0).toLocaleString() + '</div><div class="aud-l">Instagram</div></div>' +
        '<div><div class="aud-n">' + (d.tiktok || 0).toLocaleString() + '</div><div class="aud-l">TikTok</div></div>' +
        '<div><div class="aud-n">' + (d.youtube || 0).toLocaleString() + '</div><div class="aud-l">YouTube</div></div></div>' +
        (d.as_of ? '<p class="muted">As of ' + esc(d.as_of) + ". " + esc(d.note || "") + "</p>" : "");
    }
    html += "</div>";
    div.innerHTML = html; if(page.person==="jacob"){var ji=div.querySelector(".cred-frame.head img"); if(ji){ji.style.cssText="width:100%;height:100%;object-fit:cover;object-position:center;display:block;";}} if(page.person==="the-js"){var halves=div.querySelectorAll(".cred-half>img"); if(halves[1])halves[1].style.cssText="width:100%;height:100%;object-fit:cover;object-position:center;display:block;";}
    box.appendChild(div); attachArtworkEditor(div,"dossier_sections",s,"section_artwork","section artwork"); universalMenu(div,[["Edit section content",function(){editStructuredRecord("dossier_sections",s,"body");}],["Delete",function(){deleteRecord("dossier_sections",s,"dossier sections item");}]] );
  });
  /* Performance map + venue thumbnails. Photos are visible up front;
     selecting a pin or thumbnail opens one detail panel. */
  var list = el("venueList");
  var map = el("performanceMap");
  var detail = el("venueDetail");
  if (list && map && detail) {
    addAdminAction(list, "+ Add venue", function () { adminVenue(null); });
    var cityPoints = {
      "Atlanta": [45, 27], "Jacksonville": [63, 39], "New Orleans": [38, 54],
      "Hollywood": [69, 70], "Homestead": [66, 86], "Wynwood": [73, 76],
      "Brickell": [75, 79], "Miami": [72, 79]
    };
    var cityCounts = {};
    function venuePoint(v) {
      var base = cityPoints[v.city] || [50, 50];
      var n = cityCounts[v.city] || 0;
      cityCounts[v.city] = n + 1;
      var offsets = [[0,0],[-4,-3],[4,-3],[-5,3],[5,3],[-2,-6],[2,6],[-7,0],[7,0],[-3,7],[3,-7],[0,-9],[0,9]];
      var o = offsets[n % offsets.length];
      return [Math.max(5, Math.min(95, base[0] + o[0])), Math.max(7, Math.min(93, base[1] + o[1]))];
    }
    var points = venues.map(venuePoint);
    map.innerHTML =
      '<svg class="performance-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M45 27 C55 30 60 34 63 39 C55 45 46 50 38 54 C50 63 62 70 72 79" />' +
      '<path d="M72 79 C70 76 69 73 69 70 M72 79 C70 82 68 84 66 86" /></svg>' +
      '<span class="map-city" style="left:45%;top:20%">Atlanta</span>' +
      '<span class="map-city" style="left:63%;top:32%">Jacksonville</span>' +
      '<span class="map-city" style="left:38%;top:46%">New Orleans</span>' +
      '<span class="map-city" style="left:72%;top:91%">Miami</span>';
    function selectVenue(v, index) {
      map.querySelectorAll(".map-pin").forEach(function (pin, i) { pin.classList.toggle("on", i === index); });
      list.querySelectorAll(".venue-thumb-card").forEach(function (card, i) { card.classList.toggle("on", i === index); });
      detail.innerHTML =
        (v.photo_url ? '<button type="button" class="venue-detail-photo" aria-label="View photo of ' + esc(v.name) + ' full screen"><img src="' + esc(v.photo_url) + '" alt="Photo of ' + esc(v.name) + '"></button>' : '<div class="venue-detail-photo empty"><span>' + esc(v.name) + '</span></div>') +
        '<div class="venue-detail-copy"><span>' + esc([v.city, v.event, v.event_date].filter(Boolean).join(" · ")) + '</span><h4>' + esc(v.name) + '</h4>' +
        (v.description ? '<p>' + esc(v.description) + '</p>' : '') + '</div>';
      var img = detail.querySelector(".venue-detail-photo img");
      if (img) img.addEventListener("click", function () { viewPhoto(v.photo_url); });
    }
    var miamiArea = ["Miami", "Wynwood", "Brickell"];
    var miamiVenues = venues.map(function (v, i) { return { v: v, i: i }; }).filter(function (x) { return miamiArea.indexOf(x.v.city) >= 0; });
    if (miamiVenues.length) {
      var cluster = document.createElement("button");
      cluster.type = "button";
      cluster.className = "map-pin map-cluster";
      cluster.style.left = "72%";
      cluster.style.top = "79%";
      cluster.innerHTML = '<span style="color:#fffaf0!important;-webkit-text-fill-color:#fffaf0!important">' + miamiVenues.length + "</span>"; cluster.style.setProperty("color", "#fffaf0", "important"); cluster.style.setProperty("background", "#2f2416", "important");
      cluster.title = miamiVenues.length + " Miami-area venues";
      cluster.setAttribute("aria-label", "Show " + miamiVenues.length + " Miami-area venues in the thumbnail grid");
      cluster.onclick = function () {
        selectVenue(miamiVenues[0].v, miamiVenues[0].i);
        list.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      map.appendChild(cluster);
    }
    venues.forEach(function (v, index) {
      if (miamiArea.indexOf(v.city) < 0) {
        var pin = document.createElement("button");
        pin.type = "button";
        pin.className = "map-pin";
        pin.style.left = points[index][0] + "%";
        pin.style.top = points[index][1] + "%";
        pin.textContent = String(index + 1);
        pin.title = v.name + (v.city ? " · " + v.city : "");
        pin.setAttribute("aria-label", "Show " + v.name);
        pin.onclick = function () { selectVenue(v, index); };
        map.appendChild(pin);
      }

      var wrap = document.createElement("div");
      wrap.className = "venue-thumb-wrap";
      var card = document.createElement("button");
      card.type = "button";
      card.className = "visual-card venue-thumb-card";
      card.innerHTML =
        '<span class="visual-thumb">' + (v.photo_url ? '<img loading="lazy" src="' + esc(v.photo_url) + '" alt="Photo of ' + esc(v.name) + '">' : '<span class="visual-monogram">' + esc(v.name.slice(0, 1)) + '</span>') +
        '<span class="visual-number">' + String(index + 1).padStart(2, "0") + '</span></span>' +
        '<strong>' + esc(v.name) + '</strong><small>' + esc([v.city, v.event].filter(Boolean).join(" · ")) + '</small>';
      card.onclick = function () { selectVenue(v, index); detail.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
      wrap.appendChild(card);
      universalMenu(wrap, [["Edit venue", function () { adminVenue(v); }], ["Delete venue", function () { deleteRecord("dossier_venues", v, "venue"); }]]);
      list.appendChild(wrap);
    });
    if (venues.length) selectVenue(venues[0], 0);
  }
}

/* ---------- credentials ---------- */
/* The Credentials tab keeps each page's own look: white paper, black ink,
   Georgia serif headings, Helvetica body, black rules, small uppercase
   letter-spaced section labels. The J's first as the intro, then
   JAYCIE J, then Jacob. Photos are uploaded in-app where missing. */
function credentialVideo(url,title) {
  if(!url)return "";
  var u;try{u=new URL(url);}catch(e){return "";}
  if(u.protocol!=="https:" && u.protocol!=="http:")return "";
  var id="";
  if(u.hostname==="youtu.be")id=u.pathname.split("/")[1];
  else if(/^(www\.|m\.)?youtube\.com$/.test(u.hostname))id=u.searchParams.get("v")||u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]||"";
  if(!/^[A-Za-z0-9_-]{11}$/.test(id))return '<a href="'+esc(u.href)+'" target="_blank" rel="noopener">Watch ↗</a>';
  return '<a class="cred-video-preview" style="display:block;position:relative;max-width:420px;margin:10px 0 16px;text-decoration:none" href="'+esc(u.href)+'" target="_blank" rel="noopener"><img loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover" src="https://i.ytimg.com/vi/'+id+'/hqdefault.jpg" alt="'+esc(title||"Video preview")+'"><span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#fffaf0ed;color:#000;border-radius:50%;padding:12px 16px">▶</span></a>';
}
function credPageBlock(page, mode) {
  var d = page.details || {};
  var div = document.createElement("div");
  div.className = "cred-page";
  div.id = "cred-" + page.person;
  var html = "";
  function original(i, style) {
    var a = (d.original_images || {})[i];
    return a && /^data:image\/(jpeg|png|webp);base64,/.test(a.src) ? '<img loading="lazy" style="' + (style || 'width:100%;height:100%;object-fit:cover;object-position:center top;display:block') + '" src="' + esc(a.src) + '" alt="' + esc(a.alt || '') + '">' : '';
  }
  if (page.person === "the-js") {
    html += '<p class="cred-kicker">Call Us The J&rsquo;s</p>' +
      '<h3 class="cred-h1">' + esc(page.name) + '</h3>' +
      '<p class="cred-sub">' + esc(page.title || "") + "</p>" +
      '<h4 class="cred-h2">Meet The J&rsquo;s</h4>' +
      '<div class="cred-trio">' +
      '<div class="cred-frame">' + (original(0) || '<span>No photo yet</span>') + '</div>' +
      '<div class="cred-frame">' + (original(1) || '<span>No photo yet</span>') + '</div>' +
      '<div class="cred-frame">' + (original(2) || '<span>No photo yet</span>') + '</div></div>' +
      '<h4 class="cred-h2">The Two Halves</h4>' +
      '<div class="cred-half">' + original(3) + '<p class="cred-role">' + esc((d.jaycie || {}).role || "The Performer") + '</p><h5 class="cred-h3">Jaycie J</h5><p>' + esc((d.jaycie || {}).para || "") + '</p>' +
      '<button type="button" class="btn small ghost" data-goto-cred="jaycie">Jaycie J Credentials</button></div>' +
      '<div class="cred-half">' + original(4) + '<p class="cred-role">' + esc((d.jacob || {}).role || "The Social Strategist") + '</p><h5 class="cred-h3">Jacob Martinolich</h5><p>' + esc((d.jacob || {}).para || "") + '</p>' +
      '<button type="button" class="btn small ghost" data-goto-cred="jacob">Jacob Martinolich Credentials</button></div>' +
      '<h4 class="cred-h2">Together</h4>' +
      '<div class="cred-frame wide">' + (original(5) || '<span>No photo yet</span>') + '</div>' +
      "<p>" + esc(d.together_para || "") + "</p>";
  } else if (page.person === "jaycie") {
    var f = d.facts || {};
    html += '<div class="cred-frame head">' + (original(0) || '<span>No photo yet</span>') + '</div>' +
      '<h3 class="cred-h1">' + esc(page.name) + "</h3>" +
      '<dl class="cred-facts">' +
      (f.name ? "<dt>Name</dt><dd>" + esc(f.name) + "</dd>" : "") +
      (f.based ? "<dt>Based</dt><dd>" + esc(f.based) + "</dd>" : "") +
      (f.from ? "<dt>From</dt><dd>" + esc(f.from) + "</dd>" : "") +
      (f.booking ? '<dt>Booking</dt><dd><a href="mailto:' + esc(f.booking) + '">' + esc(f.booking) + "</a></dd>" : "") +
      (f.instagram ? '<dt>Instagram</dt><dd><a href="' + esc(f.instagram_url || "") + '" target="_blank" rel="noopener">' + esc(f.instagram) + "</a></dd>" : "") + "</dl>" +
      '<h4 class="cred-h2">Television &amp; Film</h4><p class="cred-sub">As Seen On — Universal Pictures · VH1 · Netflix · JACK TV</p>' + '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">' + [6,7,8,9].map(function(i){return original(i,'height:36px;width:auto;max-width:100%');}).join('') + '</div>' +
      '<div class="visual-grid credit-grid">' + ((d.tv_film || []).map(function (t) {
        return '<article class="credit-card"><span>' + esc([t.network, t.year].filter(Boolean).join(" · ")) + '</span><strong>' + esc(t.title) + '</strong>' +
          (t.detail ? '<small>' + esc(t.detail) + '</small>' : '') + credentialVideo(t.url,t.title) + '</article>';
      }).join("")) + '</div>';
  } else if (page.person === "jacob") {
    var jf = d.facts || {};
    var joint = credentialPages.find(function(p){return p.person === "the-js";});
    var portrait = joint && ((joint.details || {}).original_images || {})[4];
    var jointPortrait = portrait && /^data:image\/(jpeg|png|webp);base64,/.test(portrait.src) ? '<img loading="lazy" style="width:100%;height:100%;object-fit:cover;object-position:center;display:block;" src="' + esc(portrait.src) + '" alt="Jacob Martinolich">' : '';
    html += '<div class="cred-frame head">' + (original(0) || jointPortrait || '<span>No photo yet</span>') + '</div>' +
      '<h3 class="cred-h1">' + esc(page.name) + "</h3>" +
      '<dl class="cred-facts">' +
      (jf.based ? "<dt>Based</dt><dd>" + esc(jf.based) + "</dd>" : "") +
      (jf.education ? "<dt>Education</dt><dd>" + esc(jf.education) + "</dd>" : "") +
      (jf.language ? "<dt>Language</dt><dd>" + esc(jf.language) + "</dd>" : "") +
      (jf.email ? '<dt>Email</dt><dd><a href="mailto:' + esc(jf.email) + '">' + esc(jf.email) + "</a></dd>" : "") +
      (jf.instagram ? '<dt>Instagram</dt><dd><a href="' + esc(jf.instagram_url || "") + '" target="_blank" rel="noopener">' + esc(jf.instagram) + "</a></dd>" : "") + "</dl>" +
      '<div class="visual-grid credit-grid">' + ((d.sections || []).filter(function(s){var screen=/^(Television|Music Video|Film|Screen)$/i.test(s.heading||"");return mode==="Casting"?screen:mode==="Professional"?!screen:true;}).map(function (s) {
        var words=[s.heading,s.title,s.meta].join(" "); var logo=/\brbln\b/i.test(words)?0:/american dream/i.test(words)?1:/\bexp\b/i.test(words)?2:/music\s*(?:&|and)\s*lights/i.test(words)?3:-1;
        return '<article class="credit-card"><span>' + esc(s.heading) + '</span>' + (logo>=0?original("logo"+logo,"display:block;width:auto;max-width:160px;max-height:64px;object-fit:contain;margin:8px 0 12px"):"") +
          '<strong>' + esc(s.title) + '</strong>' +
          (s.meta ? '<small>' + esc(s.meta) + '</small>' : '') +
          (s.body ? '<p>' + esc(s.body) + '</p>' : '') +
          credentialVideo(s.video_url,s.title) +
          (s.link_url ? '<p><a href="' + esc(s.link_url) + '" target="_blank" rel="noopener">' + esc(s.link_label || "Link") + ' ↗</a></p>' : '') + '</article>';
      }).join("")) + '</div>';
  }
  
  div.innerHTML = html;
  div.querySelectorAll("[data-goto-cred]").forEach(function (b) {
    b.addEventListener("click", function () {
      selectedCredential = b.getAttribute("data-goto-cred"); renderCredentials(); el("credPages").scrollIntoView({block:"start"});
    });
  });
  var eb = div.querySelector("[data-edit-cred]");
  if (eb) eb.addEventListener("click", function () { openCredPageForm(page); });
  return div;
}
var selectedCredential = null, representationMode = "Music";
function renderCredentials() {
  var box = el("credPages"); var ds=el("dossierSections");if(ds&&box.contains(ds))el("tab-dossier").appendChild(ds); box.innerHTML = "";
  el("credCounts").textContent = "";
  var selected = credentialPages.find(function(p){return p.person === selectedCredential;});
  if(selected){
    var back=document.createElement("button"); back.className="backbtn habitat-local-return"; back.textContent="‹ Talent & Representation";
    back.style.marginBottom="16px"; back.onclick=function(){selectedCredential=null;renderCredentials();box.scrollIntoView({block:"start"});};
    box.appendChild(back);
    var modes=document.createElement("div");modes.className="representation-nav";modes.style.cssText="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:8px 0 16px;border-bottom:1px solid #75603e";box.appendChild(modes);
    if(isAdmin){var identityEdit=document.createElement("button");identityEdit.type="button";identityEdit.className="btn small ghost";identityEdit.dataset.buildOnly="";identityEdit.textContent="Edit identity";identityEdit.onclick=function(){openCredPageForm(selected);};box.appendChild(identityEdit);}
    var choices=selected.person==="jaycie"?["Music","Casting"]:selected.person==="the-js"?["Casting"]:["Professional","Casting"];
    if(!choices.includes(representationMode))representationMode=choices[0];
    choices.forEach(function(mode){var b=document.createElement("button");b.type="button";b.className="representation-tab";b.style.cssText="background:transparent;border:0;border-radius:0;box-shadow:none;padding:10px 2px;color:inherit;font:inherit;border-bottom:2px solid "+(representationMode===mode?"#b49a63":"transparent");b.setAttribute("aria-pressed",String(representationMode===mode));b.textContent=mode;b.onclick=function(){representationMode=mode;renderCredentials();};modes.appendChild(b);});
    if(representationMode==="Music"&&selected.person==="jaycie"){
      renderDossier();box.appendChild(el("dossierSections"));el("dossierSections").hidden=false;
    }else{box.appendChild(credPageBlock(selected,representationMode));}
    return;
  }
  var grid=document.createElement("div");grid.className="credential-entrance";
  grid.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:680px;margin:auto";
  ["the-js","jaycie","jacob"].forEach(function(person){
    var p=credentialPages.find(function(x){return x.person===person;});if(!p)return;
    var card=document.createElement("button");card.type="button";
    card.style.cssText="display:block;min-width:0;width:100%;padding:12px;background:#f7f1e5;color:#000;border:1px solid #b49a63;text-align:center;cursor:pointer";
    if(person==="the-js")card.style.gridColumn="1 / -1";
    var images=(p.details||{}).original_images||{};
    var photo=images.cover||(person==="the-js"?(images[5]||images[0]):images[0]);
    if(photo && /^data:image\/(jpeg|png|webp);base64,/.test(photo.src)){
      var img=document.createElement("img");img.src=photo.src;img.alt=photo.alt||p.name;
      img.style.cssText=person==="the-js"?"display:block;width:100%;height:auto;object-fit:contain;":person==="jacob"?"display:block;width:100%;object-fit:cover;object-position:center 88%;aspect-ratio:1;":"display:block;width:100%;object-fit:cover;object-position:center top;aspect-ratio:1;";
      card.appendChild(img);
    }
    var name=document.createElement("h3");name.className="font-display";name.style.cssText="font-size:clamp(18px,4vw,26px);margin:10px 0 4px";name.textContent=p.name;card.appendChild(name);
    var link=document.createElement("span");link.style.cssText="font-size:11px;letter-spacing:.12em;text-transform:uppercase";link.textContent="Explore identity ↗";card.appendChild(link);
    card.onclick=function(){selectedCredential=person;renderCredentials();box.scrollIntoView({block:"start"});};var wrap=document.createElement("div");if(person==="the-js")wrap.style.gridColumn="1 / -1";wrap.appendChild(card);universalMenu(wrap,[["Edit credentials",function(){openCredPageForm(p);}],["Delete",function(){deleteRecord("credentials",p,"credentials item");}]] );grid.appendChild(wrap);
  });
  box.appendChild(grid);

}
function openCredPageForm(page) {
  nextEditor={kind:"credPage",args:[page.person]};
  var d = page.details || {};
  var inner = "";
  if (page.person === "the-js") {
    inner = '<label>Jaycie — The Performer, in a paragraph</label><textarea name="jaycie_para">' + esc((d.jaycie || {}).para || "") + "</textarea>" +
      '<label>Jacob — The Social Strategist, in a paragraph</label><textarea name="jacob_para">' + esc((d.jacob || {}).para || "") + "</textarea>" +
      '<label>Together</label><textarea name="together_para">' + esc(d.together_para || "") + "</textarea>";
  } else if (page.person === "jaycie") {
    var f=d.facts||{};
    inner=[["based","Based"],["from","From"],["booking","Booking email"],["instagram","Instagram"],["instagram_url","Instagram URL"]].map(function(pair){return '<label>'+pair[1]+'</label><input name="'+pair[0]+'" value="'+esc(f[pair[0]]||"")+'">';}).join("");
    inner+='<p class="muted">Music history is edited in Music. Press and screen credits are edited in Media Archive.</p>';
  } else {
    var secText = (d.sections || []).map(function (s) {
      return [s.heading, s.meta, s.title, s.body, s.link_label, s.link_url, s.video_url].map(function (x) { return x == null ? "" : x; }).join(" | ");
    }).join("\n");
    var f = d.facts || {};
    inner = '<label>Based</label><input name="based" value="'+esc(f.based||'')+'"><label>Instagram URL</label><input name="instagram_url" value="'+esc(f.instagram_url||'')+'"><label>Education</label><input name="education" value="' + esc(f.education || "") + '" />' +
      '<label>Language</label><input name="language" value="' + esc(f.language || "") + '" />' +
      '<label>Email</label><input name="email" value="' + esc(f.email || "") + '" />' +
      '<label>Instagram</label><input name="instagram" value="' + esc(f.instagram || "") + '" />' +
      '<label>Sections (one per line: Heading | Meta | Title | Body | Link label | Link URL | Video URL)</label><textarea name="sections">' + esc(secText) + "</textarea>";
  }
  var assetSlots = page.person==="the-js"?["Shared photo 1","Shared photo 2","Shared photo 3","Jaycie portrait","Jacob portrait","Together photo"]:page.person==="jaycie"?["Headshot","Spotify logo","Apple Music logo","YouTube logo","Featured image","Press image","Universal Pictures logo","VH1 logo","Netflix logo","JACK TV logo"]:["Headshot"];
  var logoNames=["RBLN","The American Dream","eXp Realty","Music & Lights Entertainment"];
  var assetFields=assetSlots.map(function(label,i){return {key:String(i),label:label};});
  if(page.person==="jacob")logoNames.forEach(function(label,i){assetFields.push({key:"logo"+i,label:label+" logo"});});
  assetFields.push({key:"cover",label:"Credentials cover"});
  inner+='<h3>Images &amp; logos</h3>'+assetFields.map(function(a){
    var img=(d.original_images||{})[a.key];
    return '<div style="border-top:1px solid #b49a63;padding:10px 0"><label>'+esc(a.label)+'</label>'+(img&&/^data:image\/(jpeg|png|webp);base64,/.test(img.src)?'<img style="display:block;max-width:120px;max-height:70px;object-fit:contain;margin:6px 0" src="'+esc(img.src)+'" alt="">':'')+'<input type="file" name="asset_'+a.key+'" accept="image/jpeg,image/png,image/webp"><label><input type="checkbox" name="remove_'+a.key+'"> Remove image</label></div>';
  }).join("");

  var form = openForm("Edit credentials — " + page.name, inner +
    '<div class="btnrow"><button class="btn" type="submit">Save credentials</button>' +
    '<button class="btn ghost" type="button" data-close-form>Cancel</button></div>');
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var details = JSON.parse(JSON.stringify(d));
    if (page.person === "the-js") {
      details.jaycie = Object.assign({}, details.jaycie, { para: formVal(form, "jaycie_para") || null });
      details.jacob = Object.assign({}, details.jacob, { para: formVal(form, "jacob_para") || null });
      details.together_para = formVal(form, "together_para") || null;
    } else if (page.person === "jaycie") {
      details.facts=Object.assign({},details.facts);
      ["based","from","booking","instagram","instagram_url"].forEach(function(k){details.facts[k]=formVal(form,k)||null;});
    } else {
      details.facts = Object.assign({}, details.facts, {
        based: formVal(form,"based")||null,
        instagram_url: formVal(form,"instagram_url")||null,
        education: formVal(form, "education") || null,
        language: formVal(form, "language") || null,
        email: formVal(form, "email") || null,
        instagram: formVal(form, "instagram") || null
      });
      details.sections = formVal(form, "sections").split("\n").map(function (line) {
        var p = line.split("|").map(function (x) { return x.trim(); });
        if (!p[0]) return null;
        return { heading: p[0], meta: p[1] || null, title: p[2] || null, body: p[3] || null, link_label: p[4] || null, link_url: p[5] || null, video_url: p[6] || null };
      }).filter(Boolean);
    }
    details.original_images=Object.assign({},details.original_images);
    try{
      for(var asset of assetFields){
        var input=form.querySelector('[name="asset_'+asset.key+'"]'), file=input&&input.files[0];
        if(form.querySelector('[name="remove_'+asset.key+'"]').checked)delete details.original_images[asset.key];
        if(file){
          if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5000000)throw Error("Choose JPEG, PNG or WebP under 5 MB.");
          var src=await new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){resolve(reader.result);};reader.onerror=reject;reader.readAsDataURL(file);});
          details.original_images[asset.key]={src:src,alt:asset.label};
        }
      }
    }catch(err){showError(err.message||"Could not read image.");return;}
    var res = await db.from("credentials").update({ details: details }).eq("id", page.id).select("id").single();
    if (res.error) { showError("Could not save credentials: " + res.error.message); return; }
    closeOv("formOverlay");
    await loadAll();
  });
  form.querySelector("[data-close-form]").addEventListener("click", function () { requestEditorExit(); });
}

/* ---------- music ---------- */
/* The Music tab keeps each item's own look. The EP mockup keeps its sonic
   mockup look (Cormorant Garamond display, the swell, the mirror, the
   five sketches, the album-only source list). The beat card keeps its
   journal look (cream paper, dot grid, mono filing labels, red
   handwriting). Music content is edited in the source artifacts and
   re-seeded, not through an in-app form. */
function renderMusic() {
  el("musicCounts").textContent = "EPK · Discography · Music Videos · Producer Brief";
  var box = el("musicItems"); box.innerHTML = "";
  var covers = window.JAYCIE_MUSIC_COVERS || {};
  var snapshot = (dossierSections.find(function (x) { return x.section_key === "snapshot"; }) || {}).body || {};
  var highlights = ((dossierSections.find(function (x) { return x.section_key === "highlights"; }) || {}).body || {}).rows || [];
  var audience = (dossierSections.find(function (x) { return x.section_key === "audience"; }) || {}).body || {};
  var discography = [
    ["Killing Spree", "2023", "Debut single", "https://open.spotify.com/track/2peEyFYRMyvUsxCasHkXRJ"],
    ["Shut Up", "2023", "Single", "https://open.spotify.com/track/5E5ydnO8GZ3FWaS1qCZGpF"],
    ["Killa Bitch", "2023", "EDM remix · with DAVID BLK", "https://open.spotify.com/track/0gA3Wikk2H0APbOMjmQlqe"],
    ["Illusions", "2023", "Single · official video", "https://open.spotify.com/track/0hqUECsISZjHxXLrVCqC2r"],
    ["TAG", "2024", "Single", "https://open.spotify.com/track/2vgjYPF5gCbeFmrTgq2TX0"],
    ["POPPIN'", "2024", "Single", "https://open.spotify.com/track/6hpKFiI9m6sE5471YOM452"],
    ["DO IT!", "2024", "Single · re-released 2025", "https://open.spotify.com/track/56ly5ESfY2aAiOrTOSxRiK"],
    ["WACKADOODLE", "2024", "Freestyle single", "https://open.spotify.com/track/2bpx1eCOoAyDQrePxjbEag"],
    ["TO THE TOP", "2026", "Feature · Baby Rouge FOCUS EP", "https://open.spotify.com/track/7KzsHFtmjcIwoLEee0hquQ"]
  ];
  var videos = [
    ["Illusions", "Official Music Video", "https://www.youtube.com/watch?v=wotiMMckDBc"],
    ["DO IT!", "Live at LitFest Jacksonville", "https://youtu.be/SWoy96pXkfw"],
    ["Performance Reel", "JAYCIE J live", "https://youtube.com/shorts/a-PE-GKEnu8"]
  ];
  function musicCard(id, label, title, note, image) {
    return '<button type="button" class="visual-card music-room-card" data-music-room="' + id + '">' +
      '<span class="visual-thumb">' + (image ? '<img loading="lazy" src="' + esc(image) + '" alt="">' : '<span class="visual-monogram">J</span>') + '</span>' +
      '<small>' + esc(label) + '</small><strong>' + esc(title) + '</strong><small>' + esc(note) + '</small></button>';
  }
  var epk = document.createElement("section");
  epk.className = "music-epk";
  epk.innerHTML =
    '<section id="music-epk" class="music-section music-lead"><p class="ep-kicker">Electronic Press Kit</p><h3 class="music-h1">JAYCIE J</h3>' +
    '<div class="music-epk-grid"><div class="music-epk-photo-wrap">' + (covers["JAYCIE J"] ? '<img class="music-epk-photo" src="' + esc(covers["JAYCIE J"]) + '" alt="JAYCIE J at a studio microphone">' : '') + '</div><div class="music-epk-info">' +
    '<p class="cred-role">The Performer</p>' +
    '<dl class="music-facts-list"><dt>Based</dt><dd>' + esc(snapshot.based || "New Orleans, Louisiana") + '</dd><dt>From</dt><dd>' + esc(snapshot.from || "Houma, Louisiana") + '</dd><dt>Live</dt><dd>' + (dossierVenues.length || 18) + ' performance venues</dd></dl>' +
    '<div class="music-socials"><a href="https://open.spotify.com/artist/6cF5WKpdlgt1ABI1QcAy2D" target="_blank" rel="noopener" aria-label="JAYCIE J on Spotify" title="Spotify"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1db954"/><path d="M7 9.2c3.4-1 6.8-.7 9.7.8M7.4 12c2.8-.8 5.6-.5 8 .7M7.8 14.6c2.2-.6 4.4-.4 6.3.6" fill="none" stroke="#111" stroke-width="1.7" stroke-linecap="round"/></svg></a>' +
    '<a href="' + esc(snapshot.instagram_url || "https://instagram.com/iamjayciej") + '" target="_blank" rel="noopener" aria-label="JAYCIE J on Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".5" stop-color="#d62976"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#ig)"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.25" fill="#fff"/></svg></a>' +
    '<a class="music-booking" href="mailto:' + esc(snapshot.booking || "bookjayciej@gmail.com") + '">Booking ↗</a>' + '</div></div></div>' +
    '<h4 class="music-at-glance">JAYCIE J, at a glance</h4>' +
    (((snapshot.bio || []).length ? snapshot.bio : ["JAYCIE J is a rapper, singer and songwriter from Houma, Louisiana, but knowing that only gets you so far. Her music has little interest in deciding which version of her gets the microphone. What matters more is what happens when all of it belongs to the same person."]).map(function (x) { return '<p class="dossier-p music-bio">' + esc(x) + '</p>'; }).join("")) +
    '<div class="visual-grid highlight-grid">' + highlights.map(function (r) {
      return '<div class="highlight-tile"><span>' + esc(r.label) + '</span><strong>' + esc(r.text) + '</strong></div>';
    }).join("") + '</div>' +
    (audience.instagram ? '<div class="aud-strip"><div><div class="aud-n">' + Number(audience.instagram).toLocaleString() + '</div><div class="aud-l">Instagram</div></div><div><div class="aud-n">' + Number(audience.tiktok || 0).toLocaleString() + '</div><div class="aud-l">TikTok</div></div><div><div class="aud-n">' + Number(audience.youtube || 0).toLocaleString() + '</div><div class="aud-l">YouTube</div></div></div><p class="muted">Audience counts as of ' + esc(audience.as_of || "the EPK build") + '.</p>' : '') +
    '</section>' +
    '<section id="music-discography" class="music-section"><h3 class="music-h1">Discography</h3>' +
    '<div class="visual-grid discography-grid">' + discography.map(function (t, i) {
      var art = covers[t[0]];
      var trackId = (t[3].match(/track\/([A-Za-z0-9]+)/) || [])[1] || "";
      return '<article class="visual-card discography-card"><button type="button" class="discography-play" data-track-id="' + esc(trackId) + '" data-track-title="' + esc(t[0]) + '" aria-label="Play a snippet of ' + esc(t[0]) + '"><span class="visual-thumb square">' +
        (art ? '<img loading="lazy" src="' + esc(art) + '" alt="' + esc(t[0]) + ' cover art">' : '<span class="visual-monogram">J</span>') +
        '<span class="visual-number">' + String(i + 1).padStart(2, "0") + '</span><span class="discography-play-mark">▶</span></span></button>' +
        '<a class="discography-title" href="' + esc(t[3]) + '" target="_blank" rel="noopener">' + esc(t[0]) + '</a><small>' + esc(t[1] + " · " + t[2]) + '</small></article>';
    }).join("") + '</div><div id="discographyPlayer" class="discography-player" hidden><p id="discographyNow"></p><div id="discographyEmbed"></div></div></section>' +
    '<section id="music-videos" class="music-section"><h3 class="music-h1">Music Videos</h3>' +
    '<div class="visual-grid video-grid">' + videos.map(function (v) {
      var id = "";
      try { var u = new URL(v[2]); id = u.hostname === "youtu.be" ? u.pathname.split("/")[1] : u.pathname.indexOf("/shorts/") === 0 ? u.pathname.split("/")[2] : u.searchParams.get("v") || ""; } catch (e) {}
      return '<a class="visual-card" href="' + esc(v[2]) + '" target="_blank" rel="noopener"><span class="visual-thumb">' +
        (/^[A-Za-z0-9_-]{11}$/.test(id) ? '<img loading="lazy" src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="">' : '<span class="visual-monogram">▶</span>') +
        '<span class="visual-play">▶</span></span><strong>' + esc(v[0]) + '</strong><small>' + esc(v[1]) + '</small></a>';
    }).join("") + '</div></section>' +
    '<section id="music-producer" class="music-section"><p class="ep-kicker">Next Era</p><h3 class="music-h1">Producer Brief</h3><p class="dossier-p">Before the Flood and Below Sea Level live here, after the released work.</p></section>';
  box.appendChild(epk);
  epk.querySelectorAll(".discography-play").forEach(function (btn) {
    btn.onclick = function () {
      var id = btn.getAttribute("data-track-id"), title = btn.getAttribute("data-track-title");
      if (!id) { window.open("https://open.spotify.com/artist/6cF5WKpdlgt1ABI1QcAy2D", "_blank", "noopener"); return; }
      var player = el("discographyPlayer"), embed = el("discographyEmbed"), now = el("discographyNow");
      player.hidden = false; now.textContent = "Now playing · " + title;
      epk.querySelectorAll(".discography-card").forEach(function (c) { c.classList.remove("playing"); });
      btn.closest(".discography-card").classList.add("playing");
      embed.innerHTML = "";
      function mount(api) {
        api.createController(embed, { uri: "spotify:track:" + id, width: "100%", height: 80 }, function (controller) {
          window.__habitatSpotifyController = controller;
          controller.addListener("ready", function () { controller.play(); });
        });
      }
      if (window.__habitatSpotifyApi) mount(window.__habitatSpotifyApi);
      else {
        window.onSpotifyIframeApiReady = function (api) { window.__habitatSpotifyApi = api; mount(api); };
        if (!document.querySelector('script[src*="spotify.com/embed/iframe-api"]')) {
          var script = document.createElement("script");
          script.src = "https://open.spotify.com/embed/iframe-api/v1"; script.async = true;
          document.body.appendChild(script);
        }
      }
      var rail=btn.closest(".discography-grid");if(rail)rail.scrollLeft=rail.scrollLeft;
    };
  });
  epk.querySelectorAll("[data-music-room]").forEach(function (card) {
    card.onclick = function () {
      var target = el(card.getAttribute("data-music-room"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  });
  if (!musicItems.length) return;
  var sortedMusic = musicItems.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  var producerBox = el("music-producer");
  sortedMusic.forEach(function (m) {
    var d = m.body || {};
    if (m.kind === "ep_mockup") {
      var div = document.createElement("div");
      div.className = "epmock"; div.id = "music-item-" + m.id;
      var html = '<p class="ep-kicker">JAYCIE J · EP Sonic Mockup</p>' +
        '<h3 class="ep-h1">' + esc(m.title) + "</h3>" +
        '<p class="ep-tag">' + esc(d.tagline || "") + "</p>" +
        '<div class="ep-stats">' + (d.stats || []).map(function (s) { return '<span class="ep-stat">' + esc(s) + "</span>"; }).join("") + "</div>" +
        (d.cover_image && /^data:image\/(jpeg|png|webp);base64,/.test(d.cover_image) ? '<img style="display:block;width:100%;height:auto" src="' + esc(d.cover_image) + '" alt="Original cover artwork">' : "") + '<p class="ep-cover-cap">' + esc(d.cover_caption || "") + "</p>";
      if (d.boundary) {
        html += '<h4 class="ep-h2">The Boundary</h4><div class="ep-cols">' +
          '<div><p class="ep-col-h">The EP — Lower Pressure</p><ul class="ep-ul">' + (d.boundary.ep || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
          '<div><p class="ep-col-h">The Album — Full Pressure</p><ul class="ep-ul">' + (d.boundary.album || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>";
      }
      if ((d.mirror || []).length) {
        html += '<h4 class="ep-h2">As Above, So Below</h4><p class="ep-p">The EP is the tip. The album is the mass.</p>' +
          (d.mirror.map(function (r) {
            return '<div class="ep-mirror"><span>' + esc(r.ep) + '</span><span class="ep-arrow">&rarr;</span><span>' + esc(r.album) + ' <em>(' + esc(r.beat) + ")</em></span></div>";
          }).join(""));
      }
      if ((d.principles || []).length) html += '<h4 class="ep-h2">Arrangement</h4><ol class="ep-ol">' + d.principles.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
      if (d.swell) html += '<h4 class="ep-h2">The Shape of the Swell</h4><p class="ep-p">' + esc(d.swell) + "</p>";
      if ((d.vocabulary || []).length) html += '<h4 class="ep-h2">Sonic Vocabulary</h4>' + d.vocabulary.map(function (v) { return '<p class="ep-p"><b>' + esc(v.term) + "</b> — " + esc(v.note || "") + "</p>"; }).join("");
      if (d.transition) html += '<h4 class="ep-h2">Transition Logic</h4><p class="ep-p">The chosen route: <b>' + esc(d.transition.chosen) + "</b>. The rejected route: " + esc(d.transition.rejected) + ".</p><ul class=\"ep-ul\">" + (d.transition.reasons || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      if ((d.tracks || []).length) {
        html += '<h4 class="ep-h2">Track Sketches — Five New Sketches</h4><p class="ep-p">Sketches only. EP track titles are undecided; these are Wren-proposed sketches, not agreed tracks.</p><div class="grid2">' +
          d.tracks.map(function (t, i) {
            return '<div class="ep-track"><span class="ep-tnum">' + String(i + 1).padStart(2, "0") + '</span><h5 class="ep-tname">' + esc(t.name) + '</h5><p class="ep-ttag">' + esc(t.tagline || "") + '</p><span class="ep-pressure">' + esc(t.pressure || "") + "</span></div>";
          }).join("") + "</div>";
        if (d.track_detail_note) html += '<p class="muted">' + esc(d.track_detail_note) + "</p>";
        if (d.synth_note) html += '<p class="muted">' + esc(d.synth_note) + "</p>";
      }
      if ((d.vocal_modes || []).length) html += '<h4 class="ep-h2">One Voice, Six Registers</h4>' + d.vocal_modes.map(function (v) { return '<p class="ep-p"><b>' + esc(v.mode) + "</b> — " + esc(v.tracks) + "</p>"; }).join("");
      if ((d.producer_rules || []).length) html += '<h4 class="ep-h2">For Whoever Produces This</h4><ol class="ep-ol">' + d.producer_rules.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
      if ((d.source_beats || []).length) html += '<h4 class="ep-h2">The Source — Album Material Only</h4><p class="ep-p">' + esc(d.source_note || "Below Sea Level beats, not EP tracks.") + '</p><div class="ep-beats">' + d.source_beats.map(function (b) { return '<span class="ep-beat">' + esc(b) + "</span>"; }).join("") + "</div>";
      if (d.where_it_leads) html += '<h4 class="ep-h2">Where It Leads</h4><p class="ep-p">' + esc(d.where_it_leads) + "</p>";
      if (d.closing_line) html += '<p class="ep-close">' + esc(d.closing_line) + "</p>";
      if (d.footer) html += '<p class="ep-foot">' + esc(d.footer) + (d.footer_source ? "<br>" + esc(d.footer_source) : "") + "</p>";
      div.innerHTML = html;
      div.dataset.projectSourceId=m.id;var wrap=document.createElement("details");wrap.className="producer-brief-item";wrap.innerHTML="<summary>"+esc(m.title)+"</summary>";wrap.appendChild(div);producerBox.appendChild(wrap); attachProjectSource(div,"music_item_id",m);attachArtworkEditor(div,"music_items",m,"cover_image","cover artwork"); universalMenu(div,[["Edit project content",function(){editStructuredRecord("music_items",m,"body");}],["Delete",function(){deleteRecord("music_items",m,"music items item");}]] );
    } else if (m.kind === "beat_card") {
      var card = document.createElement("div");
      card.className = "beatcard"; card.id = "music-item-" + m.id;
      var bhtml = '<div class="beat-polaroid"><span class="beat-stamp">' + esc(d.stamp || "") + '</span>' + (d.cover_image && /^data:image\/(jpeg|png|webp);base64,/.test(d.cover_image) ? '<img style="display:block;width:100%;height:auto" src="' + esc(d.cover_image) + '" alt="Original cover artwork">' : "") + '<p class="beat-cap">' + esc(d.cover_caption || "") + "</p></div>" +
        '<p class="beat-byline">' + esc(d.byline || "") + "</p>" +
        '<h3 class="beat-h1">' + esc(m.title) + "</h3>" +
        '<p class="beat-sub">' + esc(m.subtitle || "") + "</p>" +
        '<p class="beat-intro">' + esc(d.intro || "") + "</p>" +
        '<p class="beat-meta">' + esc(d.meta || "") + "</p>" +
        '<div class="beat-links">' + (d.links || []).map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + " ↗</a>"; }).join("") + "</div>";
      if (d.weather) {
        bhtml += '<h4 class="beat-h2"><span class="beat-kicker">' + esc(d.weather.kicker || "") + '</span>' + esc(d.weather.heading) + "</h4>" +
          (d.weather.rows || []).map(function (r) { return '<div class="beat-row"><span class="beat-lab">' + esc(r.label) + '</span><span>' + esc(r.text) + "</span></div>"; }).join("");
      }
      if (d.feeling) {
        bhtml += '<h4 class="beat-h2"><span class="beat-kicker">' + esc(d.feeling.kicker || "") + '</span>' + esc(d.feeling.heading) + "</h4>" +
          (d.feeling.notes || []).map(function (n) { return '<p class="beat-p"><b>' + esc(n.title) + "</b> " + esc(n.text) + "</p>"; }).join("");
      }
      if (d.timeline) {
        bhtml += '<h4 class="beat-h2"><span class="beat-kicker">' + esc(d.timeline.kicker || "") + '</span>' + esc(d.timeline.heading) + "</h4>" +
          '<div class="beat-timeline">' + (d.timeline.steps || []).map(function (s) {
            return '<div class="beat-step' + (s[0] === "0:55" ? " hit" : "") + '"><span class="beat-time">' + esc(s[0]) + '</span><span>' + esc(s[1]) + "</span></div>";
          }).join("") + "</div>" +
          (d.timeline.note ? '<p class="beat-note">' + esc(d.timeline.note) + "</p>" : "");
      }
      if (d.darryl) {
        bhtml += '<h4 class="beat-h2"><span class="beat-kicker">' + esc(d.darryl.kicker || "") + '</span>' + esc(d.darryl.heading) + "</h4>" +
          '<p class="beat-p">' + esc(d.darryl.text) + "</p>";
      }
      if (d.footer) bhtml += '<p class="beat-foot">' + esc(d.footer) + "</p>";
      card.innerHTML = bhtml;
      card.dataset.projectSourceId=m.id;var wrap=document.createElement("details");wrap.className="producer-brief-item";wrap.innerHTML="<summary>"+esc(m.title)+"</summary>";wrap.appendChild(card);producerBox.appendChild(wrap); attachProjectSource(card,"music_item_id",m);attachArtworkEditor(card,"music_items",m,"cover_image","cover artwork"); universalMenu(card,[["Edit project content",function(){editStructuredRecord("music_items",m,"body");}],["Delete",function(){deleteRecord("music_items",m,"music items item");}]] );
    }
  });
}

/* ---------- boot ---------- */
(async function init() {
  if (!configured) {
    var err = el("loginError");
    err.textContent = "Add your Supabase URL and anon key in the CONFIG block at the top of index.html first.";
    err.hidden = false;
    return;
  }
  if (!window.supabase) { el("loginError").textContent = "Supabase library did not load. Check your connection and reload."; el("loginError").hidden = false; return; }
  var res = await db.auth.getSession();
  await setSession(res.data.session);
  db.auth.onAuthStateChange(function (_event, session) {
    if (session && (!user || session.user.id !== user.id)) setSession(session,_event==="SIGNED_IN");
    if (!session && user) setSession(null);
  });
})();


function chooseSectionCover(s){if(!isAdmin)return;var d=document.createElement("div");d.className="overlay sheet";d.style.zIndex="100";var w=document.createElement("div");w.className="ovwrap";d.appendChild(w);var back=document.createElement("button");back.className="backbtn";back.textContent="Cancel";back.onclick=function(){d.remove();};w.appendChild(back);var h=document.createElement("h2");h.className="ovtitle";h.textContent="Choose "+s.label+" cover";w.appendChild(h);var g=document.createElement("div");g.className="grid2";w.appendChild(g);sectionCards(s.id).filter(function(c){return c.image_url;}).forEach(function(c){var b=document.createElement("button");b.className="cardtile";b.type="button";b.innerHTML='<span class="ph"><img loading="lazy" src="'+esc(c.image_url)+'"'+fitStyle(c)+'></span>';b.onclick=async function(){b.disabled=true;var p=fitPosition(c);var payload={cover_url:c.image_url,cover_position:p[0]+"% "+p[1]+"% "+(p[2]||100)};try{var r=await db.from("sections").update(payload).eq("id",s.id).select().single();if(r.error)throw r.error;Object.assign(s,r.data);d.remove();renderSections();}catch(e){alert(e.message||String(e));b.disabled=false;}};g.appendChild(b);});document.body.appendChild(d);}

(function(){var b=el("departmentToggle"),m=el("departmentMenu");if(!b||!m)return;function close(){m.hidden=true;b.setAttribute("aria-expanded","false");}b.addEventListener("click",function(){m.hidden=!m.hidden;b.setAttribute("aria-expanded",String(!m.hidden));});m.addEventListener("click",function(e){if(e.target.closest(".tab"))close();});document.addEventListener("click",function(e){if(!m.hidden&&!m.contains(e.target)&&!b.contains(e.target))close();});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!m.hidden){close();b.focus();}});})();


var discoveryItems=[], discoveryCategory="", discoveryStatus="all";
var OPPORTUNITY_CATEGORIES=["Music","Casting","Funding","Industry Events","Brand Deals","Residencies","Other"];
var OPPORTUNITY_STATUS={new:"New",pursuing:"Pursuing",submitted:"Submitted",won:"Selected / Won",lost:"Not selected",passed:"Passed"};
var OPPORTUNITY_KIND={Music:["booking","showcase","sync","playlist","press","other"],Funding:["grant","other"],"Industry Events":["showcase","other"],"Brand Deals":["brand"],Residencies:["other"],Other:["other","press","booking","grant","sync","playlist","showcase","brand"]};
function opportunityStatusLabel(v){return OPPORTUNITY_STATUS[v]||"Not tracked";}
function opportunityMatches(v){return discoveryStatus==="all"||(discoveryStatus==="untracked"?!v:v===discoveryStatus);}
function opportunityCategory(x){return x.category||(x.kind==="grant"?"Funding":x.kind==="brand"?"Brand Deals":["booking","showcase","sync","playlist"].includes(x.kind)?"Music":"Other");}
function opportunityProjectTitle(id){var p=creativeProjects.find(function(x){return x.id===id;});return p?p.title:"";}
function opportunityTrackingFields(x,casting){var key=casting?"pipeline_status":"status";return '<label>Application progress</label><select name="'+key+'">'+(casting?'<option value="">Not tracked</option>':"")+Object.keys(OPPORTUNITY_STATUS).map(function(k){return '<option value="'+k+'"'+((x&&x[key]||(!casting?"new":""))===k?" selected":"")+'>'+OPPORTUNITY_STATUS[k]+'</option>';}).join("")+'</select><label>Deadline</label><input type="date" name="deadline" value="'+esc(x&&x.deadline||"")+'"><label>Linked project</label><select name="project_id"><option value="">Not linked</option>'+projectOptionRows(creativeProjects,x&&x.project_id)+'</select>';}
function renderOpportunityCard(x,grid){var card=document.createElement("article");card.className="typecard";card.innerHTML='<div class="cb"><h3>'+esc(x.title)+'</h3>'+fieldRow("Organization",x.org)+fieldRow("Progress",opportunityStatusLabel(x.status))+fieldRow("Deadline",x.deadline)+fieldRow("Amount",x.amount)+fieldRow("Lead",x.lead)+fieldRow("Project",opportunityProjectTitle(x.project_id))+fieldRow("Notes",x.notes)+(x.link&&/^https?:\/\//i.test(x.link)?'<a href="'+esc(x.link)+'" target="_blank" rel="noopener">Source</a>':'')+'</div>';universalMenu(card,[["Edit opportunity",function(){editDiscovery(x);}],["Delete",function(){deleteRecord("opportunities",x,"opportunity");}]]);grid.appendChild(card);}
function renderDiscovery(){
 var root=el("tab-casting"),host=el("discoveryDesk");if(!host){host=document.createElement("div");host.id="discoveryDesk";root.prepend(host);}
 Array.from(root.children).filter(function(n){return n!==host;}).forEach(function(n){n.hidden=discoveryCategory!=="Casting";});
 host.innerHTML='<h2 class="secttl font-display">Opportunity Desk</h2>';
 var filter=document.createElement("select");filter.setAttribute("aria-label","Filter application progress");filter.innerHTML='<option value="all">All application stages</option><option value="untracked">Not tracked</option>'+Object.keys(OPPORTUNITY_STATUS).map(function(k){return '<option value="'+k+'">'+OPPORTUNITY_STATUS[k]+'</option>';}).join("");filter.value=discoveryStatus;filter.onchange=function(){discoveryStatus=filter.value;renderDiscovery();};host.appendChild(filter);
 if(!discoveryCategory){var grid=document.createElement("div");grid.className="grid2";host.appendChild(grid);OPPORTUNITY_CATEGORIES.forEach(function(c){var b=document.createElement("button");b.type="button";b.className="typecard";b.style.cssText="padding:24px 12px;text-align:center;background:#faf6ed;color:#000;border:1px solid #75603e";var count=c==="Casting"?castings.filter(function(x){return opportunityMatches(x.pipeline_status);}).length:discoveryItems.filter(function(x){return opportunityCategory(x)===c&&opportunityMatches(x.status);}).length;b.textContent=c+" · "+count;b.onclick=function(){discoveryCategory=c;renderDiscovery();};grid.appendChild(b);});return;}
 var back=document.createElement("button");back.className="backbtn habitat-local-return";back.textContent="‹ All opportunities";back.onclick=function(){discoveryCategory="";renderDiscovery();};host.appendChild(back);
 if(discoveryCategory==="Casting"){renderCastingRoom();return;}
 var title=document.createElement("h3");title.className="font-display";title.textContent=discoveryCategory;host.appendChild(title);
 addAdminAction(host,"+ Add opportunity",function(){editDiscovery(null);});var grid=document.createElement("div");grid.className="grid2";host.appendChild(grid);
 var rows=discoveryItems.filter(function(x){return opportunityCategory(x)===discoveryCategory&&opportunityMatches(x.status);}).sort(function(a,b){return (a.deadline||"9999").localeCompare(b.deadline||"9999");});if(!rows.length)grid.textContent="No opportunities match this view.";rows.forEach(function(x){renderOpportunityCard(x,grid);});
}
function editDiscovery(x){
 if(!isAdmin)return;var fields=[["title","Title"],["org","Organization"],["link","Source URL"],["amount","Amount"],["lead","Lead"],["notes","Notes"]];var cat=x?opportunityCategory(x):discoveryCategory;
 var form=openForm(x?"Edit opportunity":"Add opportunity",'<label>Category</label><select name="category">'+OPPORTUNITY_CATEGORIES.filter(function(c){return c!=="Casting";}).map(function(c){return '<option'+(cat===c?" selected":"")+'>'+c+'</option>';}).join("")+'</select><label>Type</label><select name="kind"></select>'+fields.map(function(f){return '<label>'+f[1]+'</label>'+(f[0]==="notes"?'<textarea name="notes">'+esc(x&&x.notes||"")+'</textarea>':'<input name="'+f[0]+'" '+(f[0]==="title"?"required ":"")+'value="'+esc(x&&x[f[0]]||(f[0]==="lead"?"Both":""))+'">');}).join("")+opportunityTrackingFields(x,false)+'<div class="btnrow"><button type="submit" class="btn">Save</button><button type="button" class="btn ghost" data-close-form>Cancel</button></div>');
 function types(value){var opts=OPPORTUNITY_KIND[form.elements.category.value]||["other"];if(value&&!opts.includes(value))opts=opts.concat([value]);form.elements.kind.innerHTML=opts.map(function(k){return '<option value="'+k+'"'+(k===value?" selected":"")+'>'+k+'</option>';}).join("");}types(x&&x.kind);form.elements.category.onchange=function(){types(null);};form.querySelector("[data-close-form]").onclick=function(){requestEditorExit();};
 form.onsubmit=async function(e){e.preventDefault();if(!isAdmin||form._saving)return;form._saving=true;try{var p={};["category","kind","status","deadline","project_id"].concat(fields.map(function(f){return f[0];})).forEach(function(k){p[k]=formVal(form,k)||null;});p.lead=p.lead||"Both";var r=await(x?db.from("opportunities").update(p).eq("id",x.id):db.from("opportunities").insert(p)).select("id").single();if(r.error)throw r.error;discoveryCategory=p.category;closeOv("formOverlay");await loadAll();}catch(err){showError(err.message||String(err));}finally{form._saving=false;}};
}
function renderLinkedOpportunities(root,p){var items=discoveryItems.filter(function(x){return x.project_id===p.id;}),shows=castings.filter(function(x){return x.project_id===p.id;});if(!items.length&&!shows.length)return;var d=document.createElement("details");var h=document.createElement("summary");h.textContent="Opportunities · "+(items.length+shows.length);d.appendChild(h);root.appendChild(d);items.forEach(function(x){var n=document.createElement("div");n.innerHTML=fieldRow(x.title,opportunityStatusLabel(x.status));d.appendChild(n);});shows.forEach(function(x){var n=document.createElement("div");n.innerHTML=fieldRow(x.name,opportunityStatusLabel(x.pipeline_status));d.appendChild(n);});}

/* Owner-only private-space settings; no private data is kept in browser storage. */
async function renderPrivateSettings(){
 var root=el("privateSpacesList"), form=el("privateSpaceForm"), status=el("privateSpaceStatus"); if(!root||!user||activeTab()!=="settings")return;
 renderSettingsControls();renderResidencePrivacy();
 var uid=user.id, generation=loadGeneration;
 function current(){return user&&user.id===uid&&generation===loadGeneration&&activeTab()==="settings";}
 root.replaceChildren(); status.textContent="Loading private spaces…";
 var res=await db.from("private_spaces").select("id,title,residence_area").eq("owner_id",uid).order("title"); if(!current())return; if(!res.error)res.data=res.data.filter(function(x){return !["bayou-blend","home-management"].includes(x.residence_area);});
 if(res.error){status.textContent="Could not load private spaces.";return;} status.textContent=res.data.length?"":"No private spaces yet.";
 res.data.forEach(function(space){var card=document.createElement("article");card.className="typecard";var body=document.createElement("div");body.className="cb";var title=document.createElement("h3");title.textContent=space.title;var label=document.createElement("p");label.textContent="Owner only";var menu=document.createElement("details");menu.className="quiet-edit";var toggle=document.createElement("summary");toggle.textContent="⋯";toggle.setAttribute("aria-label","Private space options");var rename=document.createElement("button");rename.className="btn ghost";rename.type="button";rename.textContent="Rename";rename.onclick=function(){menu.open=false;form.elements.title.value=space.title;form.dataset.spaceId=space.id;form.querySelector("[type=submit]").textContent="Save name";form.elements.title.focus();};menu.append(toggle,rename);body.append(title,label,menu);card.append(body);root.append(card);});
 form.onsubmit=async function(e){e.preventDefault();if(!current())return;var title=form.elements.title.value.trim();if(!title)return;var id=form.dataset.spaceId,btn=form.querySelector("[type=submit]");btn.disabled=true;var write=id?await db.from("private_spaces").update({title:title}).eq("id",id).eq("owner_id",uid).select("id").single():await db.from("private_spaces").insert({title:title,owner_id:uid}).select("id").single();btn.disabled=false;if(!current())return;if(write.error){status.textContent="Could not save private space.";return;}form.reset();delete form.dataset.spaceId;btn.textContent="Create private space";renderPrivateSettings();};
}

/* Residence: private spaces are linked by stable area keys, not editable titles. */
var residenceAreas=[
 ["health-wellness","Health & Wellness","Health Binder · medical history · fitness"],
 ["heirloom","Family History","The Anatomy of JAYCIE"],
 ["bayou-blend","Kitchen & Recipes","Bayou Blend"],
 ["home-management","Home Management","Household organization"],
 ["personal-routines","Personal Care & Routines","Skincare · haircare · daily routines"]
];
var residenceChoice={};
/* The Vanity: first-person dressing suite. Records live in the owner-only
   Personal Care & Routines private space, category "Vanity". No reminders
   are activated here; historical Notion routines are reviewed first. */
var vanityArea=null,vanityPosition=null,vanityPositionOwner=null;var personalRoom="vanity";
var vanityAreas=[
 ["skin","Dressing table","Skin","Skin care, beauty rituals and the products on the table.",46,55,49,62],
 ["hair","Armoire","Hair","Hair care, styling tools and crown upkeep.",90,36,79,43],
 ["body","Bathing alcove","Body","Body care, bathing and grooming.",17,40,17,60],
 ["secretary","Secretary desk","Maintenance & Treatments","Maintenance rhythms and professional treatments, kept like correspondence.",83,77,89,65],
 ["chaise","Chaise","Care Journal & Beauty Archive","Observations, styles, product experiences and treatment history.",15,72,16,79],
 ["tray","Silver tray","Daily Care Rituals","Today's prepared tray. Optional, capacity-aware, never an obligation.",41,51,57,55],
 ["mirror","Mirror","Personal Presentation","Getting-ready history and presentation notes.",45,39,60,37]
];
function vEl(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
async function renderVanity(root,uid,current){
 
 if(vanityPositionOwner!==uid){vanityPositionOwner=uid;vanityPosition=null;vanityArea=null;}var section=vEl("section","vanity-room");root.append(section);section.dataset.habitatLocalBack="1";var vanityBack=null;section._habitatBack=function(){if(!current()||!vanityBack)return false;vanityBack();return true;};
 var sp=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area","personal-routines").maybeSingle();
 if(!current())return;
 var space=sp.data?sp.data.id:null,records=[];
 if(space){
  var rr=await db.from("private_space_records").select("id,title,content,updated_at").eq("space_id",space).eq("content->>category","Vanity").order("title");
  if(!current())return;if(!rr.error)records=rr.data||[];
 }
 var scene=vEl("div","vanity-scene");
 var img=document.createElement("img");
 img.src=(window.matchMedia("(orientation:landscape) and (min-width:700px)").matches?window.VANITY_ROOM_LANDSCAPE:window.VANITY_ROOM_PORTRAIT)||"";
 img.alt="The Vanity: a first-person dressing suite with dressing table and oval mirror, bathing alcove, armoire, secretary desk and chaise.";
 scene.append(img);
 function fitVanity(){if(!section.isConnected||scene.hidden)return;var header=document.querySelector("#appView .toprow");var top=header?header.getBoundingClientRect().bottom:0;section.style.setProperty("--vanity-top",Math.max(0,top)+"px");section.style.setProperty("--vanity-height",Math.max(240,window.innerHeight-Math.max(0,top))+"px");}
 img.addEventListener("load",fitVanity);requestAnimationFrame(fitVanity);
 var vanityResize=new ResizeObserver(function(){if(!section.isConnected){vanityResize.disconnect();return;}fitVanity();});vanityResize.observe(document.documentElement);

 var title=vEl("div","vanity-title");title.append(vEl("h3",null,"The Vanity"),vEl("p",null,"Private dressing suite"));scene.append(title);
 var detail=vEl("div","vanity-detail");detail.hidden=true;
 var nav=vEl("nav","vanity-nav");nav.setAttribute("aria-label","Vanity furnishings");
 function areaRecords(key){
  if(key==="secretary")return records.filter(function(r){return ["maintenance","treatments"].includes((r.content||{}).vanity_area);});
  if(key==="chaise")return records.filter(function(r){return ["journal","archive"].includes((r.content||{}).vanity_area);});
  return records.filter(function(r){return (r.content||{}).vanity_area===key;});
 }
 function subAreas(key){
  if(key==="secretary")return [["maintenance","Maintenance"],["treatments","Professional Treatments"]];
  if(key==="chaise")return [["journal","Care Journal"],["archive","Beauty Archive"]];
  return [[key,null]];
 }
 function openArea(key,position){
  vanityArea=key;vanityPosition={area:key,group:null,item:null,query:""};
  section.querySelectorAll(".vanity-dot,.vanity-nav button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.area===key?"true":"false");});
  var meta=vanityAreas.find(function(a){return a[0]===key;});
  detail.replaceChildren();detail.hidden=false;scene.hidden=true;
  var closeBtn=vEl("button",null,"← The Vanity");closeBtn.type="button";closeBtn.onclick=function(){detail.hidden=true;scene.hidden=false;requestAnimationFrame(fitVanity);vanityArea=null;vanityPosition=null;vanityBack=null;section.querySelectorAll(".vanity-dot,.vanity-nav button").forEach(function(b){b.setAttribute("aria-pressed","false");});};vanityBack=function(){closeBtn.click();};closeBtn.className="vanity-return";detail.append(closeBtn,vEl("h4",null,meta[2]));var approach=vEl("div","vanity-approach"),view=document.createElement("img"),wide=matchMedia("(orientation:landscape) and (min-width:700px)").matches;view.src=img.src;view.alt=meta[1];view.style.setProperty("--focus-x",meta[wide?6:4]+"%");view.style.setProperty("--focus-y",meta[wide?7:5]+"%");view.style.objectPosition=meta[wide?6:4]+"% "+meta[wide?7:5]+"%";approach.append(view);detail.append(approach);
  if(key==="skin"){renderSkinDrawers(approach);return;}
  function renderSkinDrawers(approach){
   var drawer=vEl("div","vanity-drawers"),shelf=vEl("div","vanity-shelf"),selected=null;
   var groups=[["products","Beauty Cabinet"],["routine","Daily Rituals"],["other","Care Notes"]];
   function category(r){var k=String((r.content||{}).kind||"").toLowerCase();return k==="routine"?"routine":k==="product"||!k?"products":"other";}
   function show(group){selected=group;vanityPosition.group=group;vanityPosition.item=null;shelf.replaceChildren();drawer.hidden=true;shelf.hidden=false;var back=vEl("button","vanity-return","← Dressing table");back.onclick=function(){shelf.hidden=true;drawer.hidden=false;vanityPosition.group=null;vanityPosition.item=null;vanityBack=function(){closeBtn.click();};};vanityBack=function(){back.click();};shelf.append(back,vEl("h4",null,groups.find(function(g){return g[0]===group;})[1]));var grid=vEl("div","vanity-object-grid");shelf.append(grid);
    areaRecords("skin").filter(function(r){return category(r)===group;}).forEach(function(r){var c=r.content||{},item=vEl("button","vanity-object");item.type="button";item.dataset.vanityItem=r.id;var shape=vEl("span","vanity-object-shape");shape.setAttribute("aria-hidden","true");item.append(shape,vEl("span",null,r.title));item.onclick=function(){vanityPosition.item=r.id;shelf.replaceChildren();var ret=vEl("button","vanity-return","← Drawer");ret.onclick=function(){show(group);};vanityBack=function(){ret.click();};shelf.append(ret,vEl("h4",null,r.title));if(c.brand)shelf.append(vEl("p",null,c.brand));if(c.status)shelf.append(vEl("p",null,c.status));if(c.notes)shelf.append(vEl("p",null,String(c.notes)));var edit=vEl("button","vanity-return","Edit entry");edit.onclick=function(){editVanityRecord(c.vanity_area||"skin",r);};var del=vEl("button","vanity-return","Delete entry");del.onclick=async function(){if(!confirm("Delete this entry?"))return;var w=await db.from("private_space_records").delete().eq("space_id",space).eq("id",r.id);if(!current())return;if(w.error){showError("Could not delete entry.");return;}records=records.filter(function(x){return x.id!==r.id;});show(group);};shelf.append(edit,del);};grid.append(item);});
    var add=vEl("button","vanity-return","+ Add entry");add.onclick=function(){editVanityRecord("skin",null);};shelf.append(add);
   }
   groups.forEach(function(g){var handle=vEl("button","vanity-drawer",g[1]);handle.type="button";handle.onclick=function(){show(g[0]);};drawer.append(handle);});shelf.hidden=true;detail.append(drawer,shelf);if(position&&groups.some(function(g){return g[0]===position.group;})){show(position.group);if(position.item){var target=Array.from(shelf.querySelectorAll("[data-vanity-item]")).find(function(b){return b.dataset.vanityItem===position.item;});if(target)target.click();}}
  }
  var tools=vEl("div","vanity-tools");
  var search=document.createElement("input");search.type="search";search.placeholder="Search "+meta[2].toLowerCase();search.setAttribute("aria-label","Search "+meta[2]);
  tools.append(search);
  subAreas(key).forEach(function(sub){
   var add=vEl("button","vanity-add","+ Add"+(sub[1]?" "+sub[1]:" entry"));add.type="button";
   add.onclick=function(){editVanityRecord(sub[0],null);};tools.append(add);
  });
  if(key==="secretary"){var botanicalLink=vEl("button","vanity-return","Botanical Hair Lab · Apothecary");botanicalLink.type="button";botanicalLink.onclick=function(){if(!current())return;var tab=document.querySelector('.tab[data-tab="residence-apothecary"]');if(tab)tab.click();else showError("Open the Apothecary from Residence.");};tools.append(botanicalLink);}
  detail.append(tools);
  var list=vEl("div","vanity-list");detail.append(list);
  function draw(){
   list.replaceChildren();
   var q=search.value.trim().toLowerCase();
   var items=areaRecords(key).filter(function(r){return !q||(r.title+" "+JSON.stringify(r.content||{})).toLowerCase().includes(q);});
   var weekday=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()];
   if(key==="tray")items.sort(function(a,b){return (b.title.includes(weekday)?1:0)-(a.title.includes(weekday)?1:0);});
   if(!items.length){list.append(vEl("p","hint",q?"Nothing matches that search yet.":"Nothing here yet. Add the first entry when you are ready."));return;}
   items.forEach(function(r){
    var c=r.content||{},card=vEl("article","vanity-card habitat-entry");
    card.append(vEl("h5","habitat-entry-heading",r.title+(key==="tray"&&r.title.includes(weekday)?" · Today":"")));
    if(c.brand)card.append(vEl("p",null,c.brand));
    if(c.kind)card.append(vEl("p",null,c.kind));
    if(c.status)card.append(vEl("p",null,"Status · "+c.status));
    if(c.notes)card.append(vEl("p",null,String(c.notes).replace(/[\[\]"]/g,"")));
    if(key==="tray"){
     var today=new Date().toLocaleDateString("en-CA");
     card.append(vEl("p",null,c.last_done===today?"Done today ✓":c.last_done?"Last done · "+c.last_done:"Not logged yet"));
    }
    var row=vEl("div","row");
    if(key==="tray"){
     var done=vEl("button",null,"Done today");done.type="button";
     done.onclick=async function(){
      var next=Object.assign({},c,{last_done:new Date().toLocaleDateString("en-CA")});
      var w=await db.from("private_space_records").update({content:next,updated_at:new Date().toISOString()}).eq("space_id",space).eq("id",r.id);
      if(!current())return;if(w.error){showError("Could not log that ritual.");return;}r.content=next;draw();
     };row.append(done);
    }
    var edit=vEl("button",null,"Edit");edit.type="button";edit.onclick=function(){editVanityRecord(c.vanity_area||key,r);};
    var del=vEl("button",null,"Delete");del.type="button";
    del.onclick=async function(){
     if(!window.confirm("Delete this Vanity entry?"))return;
     var w=await db.from("private_space_records").delete().eq("space_id",space).eq("id",r.id);
     if(!current())return;if(w.error){showError("Could not delete that entry.");return;}
     records=records.filter(function(x){return x.id!==r.id;});draw();
    };
    row.append(edit,del);card.append(row);list.append(card);
   });
  }
  search.value=position&&position.query||"";search.oninput=function(){vanityPosition.query=search.value;draw();};draw();
  
 }
 async function ensureSpace(){
  if(space)return space;
  var write=await db.from("private_spaces").upsert({owner_id:uid,title:"Personal Care & Routines",residence_area:"personal-routines"},{onConflict:"owner_id,residence_area",ignoreDuplicates:true}).select("id").maybeSingle();
  if(!write.error&&!write.data)write=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area","personal-routines").single();
  if(write.error||!write.data)return null;space=write.data.id;return space;
 }
 function editVanityRecord(areaKey,record){
  var c=(record&&record.content)||{};
  var f=openForm(record?"Edit Vanity entry":"Add Vanity entry",
   '<label>Title<input name="title" required maxlength="200" autocomplete="off"></label>'+
   '<label>Brand<input name="brand" maxlength="120" autocomplete="off"></label>'+
   '<label>Kind<select name="kind"><option>Product</option><option>Routine</option><option>Treatment</option><option>Journal</option><option>Archive</option><option>Presentation</option></select></label>'+
   '<label>Status<select name="status"><option></option><option>Current</option><option>Reserve</option><option>Paused</option><option>Finished</option></select></label>'+
   '<label>Notes<textarea name="notes" rows="6" autocomplete="off"></textarea></label>'+
   '<p class="hint">Private to you. No reminders are activated from The Vanity.</p>'+
   '<button type="submit" class="btn">Save entry</button>',true);
  if(record){f.elements.title.value=record.title||"";f.elements.brand.value=c.brand||"";f.elements.kind.value=c.kind||"Product";f.elements.status.value=c.status||"";f.elements.notes.value=c.notes||"";}
  f._draftBaseline=formFingerprint(f);f._draftDirty=false;
  f.onsubmit=async function(e){
   e.preventDefault();if(!current())return;
   var sid=await ensureSpace();if(!sid){showError("Could not open your private Vanity space.");return;}
   var d=new FormData(f);
   var next=Object.assign({},c,{category:"Vanity",vanity_area:areaKey,brand:String(d.get("brand")||""),kind:String(d.get("kind")||""),status:String(d.get("status")||""),notes:String(d.get("notes")||"")});
   var payload={title:String(d.get("title")),content:next};
   var w=record?await db.from("private_space_records").update(payload).eq("space_id",sid).eq("id",record.id).select("id,title,content,updated_at").single()
               :await db.from("private_space_records").insert(Object.assign({space_id:sid},payload)).select("id,title,content,updated_at").single();
   if(!current())return;if(w.error){showError("Could not save that Vanity entry.");return;}
   if(record){var i=records.findIndex(function(x){return x.id===record.id;});if(i>=0)records[i]=w.data;}
   else records.push(w.data);
   records.sort(function(a,b){return a.title.localeCompare(b.title);});
   f._draftDirty=false;closeOv("formOverlay");openArea(vanityArea||areaKey,vanityPosition);
  };
 }
 vanityAreas.forEach(function(a){
  var dot=vEl("button","vanity-dot");dot.type="button";dot.dataset.area=a[0];
  dot.style.setProperty("--x",a[4]+"%");dot.style.setProperty("--y",a[5]+"%");dot.style.setProperty("--lx",a[6]+"%");dot.style.setProperty("--ly",a[7]+"%");
  dot.setAttribute("aria-label",a[1]+": "+a[2]);dot.title=a[2];dot.setAttribute("aria-pressed","false");
  dot.onclick=function(){openArea(a[0]);};scene.append(dot);
  var link=vEl("button",null,a[2]);link.type="button";link.dataset.area=a[0];link.setAttribute("aria-pressed","false");
  link.onclick=function(){openArea(a[0]);};nav.append(link);
 });
 var importRow=vEl("div","");
 var importLabel=vEl("label",null,"Import Notion bundle");importLabel.style.cssText="font-size:13px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px 2px";
 var importInput=document.createElement("input");importInput.type="file";importInput.accept="application/json";importInput.hidden=true;
 importInput.onchange=async function(){
  var file=importInput.files[0];if(!file)return;
  try{
   var items=JSON.parse(await file.text());if(!Array.isArray(items))throw new Error("bundle");
   var sid=await ensureSpace();if(!sid)throw new Error("space");
   var have=new Set(records.map(function(r){return ((r.content||{}).vanity_area||"")+"|"+r.title.toLowerCase();}));
   var fresh=items.filter(function(i){return i&&i.title&&i.content&&!have.has((i.content.vanity_area||"")+"|"+String(i.title).toLowerCase());});
   if(fresh.length){
    var w=await db.from("private_space_records").insert(fresh.map(function(i){return {space_id:sid,title:String(i.title),content:Object.assign({category:"Vanity"},i.content)};})).select("id,title,content,updated_at");
    if(w.error)throw w.error;records=records.concat(w.data||[]);
   }
   importLabel.textContent="Imported "+fresh.length+" entries";
   if(vanityArea)openArea(vanityArea);
  }catch(e){showError("That bundle could not be imported.");}
 };
 importLabel.append(importInput);importRow.append(importLabel);
 importRow.style.cssText="position:absolute;top:12px;right:14px;z-index:5;background:rgba(250,246,237,.85);border-radius:8px;padding:2px 8px";section.append(scene,detail);
 if(vanityArea)openArea(vanityArea,vanityPosition);
}
async function renderApothecary(root,uid,current){
 var section=document.createElement("section");section.className="hb-shell apothecary-salon";root.append(section);
 section.append(hbEl("h3","hb-title","The Apothecary"),hbEl("p","hint","Private cabinet · inventory, not a prescribed regimen"));
 var sp=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area","health-wellness").maybeSingle();
 if(!current())return;if(sp.error||!sp.data){section.append(hbEl("p","hint","Health space unavailable."));return;}
 var space=sp.data.id, rr=await db.from("private_space_records").select("id,title,content,updated_at").eq("space_id",space).eq("content->>category","Apothecary").order("title");
 if(!current())return;if(rr.error){section.append(hbEl("p","hint","Cabinet could not load."));return;}
 // Display-only packshot treatment. Never modify original photographs or label facts.
 function shelfPackshot(img){
  img.addEventListener("load",function normalize(){
   img.removeEventListener("load",normalize);
   try{
    var w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)return;
    var scale=Math.min(1,640/Math.max(w,h)),cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale));w=cv.width;h=cv.height;
    var ctx=cv.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);var frame=ctx.getImageData(0,0,w,h),d=frame.data,n=w*h;
    var corners=[0,w-1,(h-1)*w,n-1].map(function(p){return [d[p*4],d[p*4+1],d[p*4+2]];});
    var bg=[0,1,2].map(function(k){return corners.reduce(function(sum,c){return sum+c[k];},0)/4;});
    if(Math.min.apply(null,bg)<175||Math.max.apply(null,bg)-Math.min.apply(null,bg)>35||corners.some(function(c){return c.some(function(v,k){return Math.abs(v-bg[k])>38;});}))return;
    var seen=new Uint8Array(n),queue=new Int32Array(n),head=0,tail=0;
    function visit(p){if(seen[p])return;seen[p]=1;var k=p*4;if(d[k+3]<10|| (Math.min(d[k],d[k+1],d[k+2])>165&&Math.max(d[k],d[k+1],d[k+2])-Math.min(d[k],d[k+1],d[k+2])<42&&Math.max(Math.abs(d[k]-bg[0]),Math.abs(d[k+1]-bg[1]),Math.abs(d[k+2]-bg[2]))<48)){queue[tail++]=p;}}
    for(var x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(var y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
    while(head<tail){var p=queue[head++],px=p%w;d[p*4+3]=0;if(px>0)visit(p-1);if(px<w-1)visit(p+1);if(p>=w)visit(p-w);if(p<n-w)visit(p+w);}
    if(tail<n*.06||tail>n*.88)return;
    var l=w,r=0,top=h,bottom=0;for(var p=0;p<n;p++){if(d[p*4+3]>100){var x=p%w,y=Math.floor(p/w);l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
    if(r-l<w*.12||bottom-top<h*.2)return;
    ctx.putImageData(frame,0,0);var out=document.createElement("canvas");out.width=out.height=480;var oc=out.getContext("2d"),sw=r-l+1,sh=bottom-top+1,fit=Math.min(440/sw,440/sh);oc.drawImage(cv,l,top,sw,sh,(480-sw*fit)/2,460-sh*fit,sw*fit,sh*fit);img.src=out.toDataURL("image/png");
   }catch(_){/* Cross-origin or unusual backgrounds: keep original. */}
  },{once:true});
 }
 var kindLabels={front:"Front packaging",back:"Back packaging",facts:"Supplement Facts",other:"Other photograph"};
 if(!window._apothecaryUrls)window._apothecaryUrls=new Map();
 function photosOf(c){var list=Array.isArray(c&&c.photos)?c.photos:[];return list.filter(function(p){return p&&typeof p.path==="string"&&p.path&&p.path.indexOf("..")<0&&p.path.charAt(0)!=="/";}).map(function(p,i){return {id:p.id||p.path,path:p.path,kind:kindLabels[p.kind]?p.kind:"other",primary:!!p.primary,sort:Number.isFinite(Number(p.sort))?Number(p.sort):i,origin:p.origin||"upload"};}).sort(function(a,b){return a.sort-b.sort;});}
 function legacyPhoto(c){var data=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test((c&&c.photo_data)||"")?c.photo_data:"";if(data)return data;return /^https:\/\//i.test((c&&c.photo_url)||"")?c.photo_url:"";}
 function coverOf(c){var photos=photosOf(c);return photos.find(function(p){return p.primary;})||photos[0]||null;}
 function privateUrl(path){if(!window._apothecaryUrls.has(path)){window._apothecaryUrls.set(path,db.storage.from("habitat-private").download(path).then(function(r){if(r.error||!r.data){window._apothecaryUrls.delete(path);return null;}var blob=r.data;if(!blob.type||blob.type==="application/octet-stream"){var ext=path.split(".").pop().toLowerCase();blob=new Blob([blob],{type:ext==="png"?"image/png":ext==="webp"?"image/webp":"image/jpeg"});}return URL.createObjectURL(blob);}).catch(function(){window._apothecaryUrls.delete(path);return null;}));}return window._apothecaryUrls.get(path);}
 async function compress(file,kind){
  try{
   var bitmap=await createImageBitmap(file),max=kind==="facts"?2000:1600,scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
   var canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   var ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);if(bitmap.close)bitmap.close();
   var hasAlpha=false;try{var px=ctx.getImageData(0,0,canvas.width,canvas.height).data;for(var i=3;i<px.length;i+=16){if(px[i]<250){hasAlpha=true;break;}}}catch(_){}
   var blob=await new Promise(function(resolve){canvas.toBlob(resolve,hasAlpha?"image/png":"image/jpeg",kind==="facts"?0.9:0.86);});
   if(blob&&blob.size)return {blob:blob,ext:hasAlpha?"png":"jpg",type:hasAlpha?"image/png":"image/jpeg"};
  }catch(_){}
  var ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
  return {blob:file,ext:ext,type:file.type||"application/octet-stream"};
 }
 async function uploadPhoto(record,file,kind){
  if(!file||!/^image\//.test(file.type||""))throw new Error("Choose an image file.");
  if(file.size>20971520)throw new Error("Maximum photograph size is 20 MB.");
  var prepared=await compress(file,kind),id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+"-"+Math.random().toString(16).slice(2));
  var path=record.id+"/apothecary-"+id+"."+prepared.ext;
  var up=await db.storage.from("habitat-private").upload(path,prepared.blob,{upsert:false,contentType:prepared.type});
  if(up.error)throw up.error;
  return {id:id,path:path,kind:kind,primary:false,sort:0,origin:"upload"};
 }
 async function saveContent(record,mutate){
  var latest=await db.from("private_space_records").select("content,updated_at").eq("space_id",space).eq("id",record.id).single();
  if(latest.error)throw latest.error;
  var next=Object.assign({},latest.data.content||{},{category:"Apothecary"});mutate(next);
  var saved=await db.from("private_space_records").update({content:next,updated_at:new Date().toISOString()}).eq("space_id",space).eq("id",record.id).eq("updated_at",latest.data.updated_at).select("id,content,updated_at").maybeSingle();
  if(saved.error)throw saved.error;
  if(!saved.data)throw new Error("This supplement changed elsewhere. Close and reopen its photographs.");
  record.content=saved.data.content;record.updated_at=saved.data.updated_at;return record;
 }
 function normalizePhotos(photos){photos.forEach(function(p,i){p.sort=i;});if(photos.length&&!photos.some(function(p){return p.primary;}))photos[0].primary=true;var seen=false;photos.forEach(function(p){if(p.primary&&seen)p.primary=false;if(p.primary)seen=true;});return photos;}
 async function savePhotos(record,photos){normalizePhotos(photos);return saveContent(record,function(next){next.photos=photos;next.photo_pending=photos.length||legacyPhoto(next)?false:true;});}
 function manager(record){
  var f=openForm(record.title+" photographs",'<div data-apoth-manager></div><p class="hint">Photographs stay in your private Habitat storage. Tap any photograph to enlarge it.</p><button class="btn ghost" type="button" data-close-form>Done</button>',true);
  if(!f)return;
  var host=f.querySelector("[data-apoth-manager]"),status=hbEl("p","hint","");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  function setStatus(text){status.textContent=text||"";}
  async function act(label,work){setStatus(label);try{await work();setStatus("Saved.");draw();}catch(e){setStatus((e&&e.message)||"Photograph change could not be saved.");}}
  function draw(){
   host.replaceChildren();
   if(/D3/i.test(record.title))host.append(hbEl("p","hint","Formulation check: the pictured sugar-free bottle and Supplement Facts containing added sugar may be different formulations. The 2,000 IU per two gummies on those facts is not treated as verified for the current bottle."));
   var uploadBox=hbEl("div");uploadBox.style.cssText="border:1px solid #b49a63;border-radius:8px;padding:12px;margin:0 0 14px;background:#faf6ed";
   var kind=hbEl("select");kind.setAttribute("aria-label","Photograph type");Object.keys(kindLabels).forEach(function(k){var o=hbEl("option",null,kindLabels[k]);o.value=k;kind.append(o);});
   var picker=hbEl("input");picker.type="file";picker.accept="image/*";picker.multiple=true;picker.setAttribute("aria-label","Choose photographs from your photo library");
   var upload=hbButton("Upload photographs",function(){
    var files=Array.from(picker.files||[]);if(!files.length){setStatus("Choose one or more photographs first.");return;}
    act("Uploading "+files.length+" photograph"+(files.length===1?"":"s")+"…",async function(){
     var photos=photosOf(record.content),uploaded=[];
     try{for(var i=0;i<files.length;i++){var p=await uploadPhoto(record,files[i],kind.value);p.sort=photos.length+uploaded.length;p.primary=!photos.length&&!uploaded.length;uploaded.push(p);}await savePhotos(record,photos.concat(uploaded));}
     catch(e){if(uploaded.length)await db.storage.from("habitat-private").remove(uploaded.map(function(p){return p.path;}));throw e;}
    });
   },"btn");
   uploadBox.append(hbEl("p","hint","Add from your iPhone photo library"),kind,picker,upload);host.append(uploadBox,status);
   var photos=photosOf(record.content),legacy=legacyPhoto(record.content);
   if(!photos.length&&!legacy)host.append(hbEl("p","hint","No photographs yet."));
   if(legacy){
    var legacyRow=hbEl("div");legacyRow.style.cssText="border-top:1px solid #b49a63;padding:12px 0";
    var legacyImg=hbEl("img");legacyImg.src=legacy;legacyImg.alt=record.title+" existing photograph";legacyImg.style.cssText="width:100%;max-height:240px;object-fit:contain;background:transparent;cursor:zoom-in";legacyImg.onclick=function(){viewPhoto(legacy);};
    legacyRow.append(legacyImg,hbEl("p","hint",photos.length?"Existing photograph, preserved until you remove it.":"Existing cover photograph. Upload a replacement and make it the cover before removing this one."));
    if(photos.length)legacyRow.append(hbButton("Remove existing photograph",function(){if(!window.confirm("Remove the existing photograph?"))return;act("Removing…",async function(){await saveContent(record,function(next){next.photo_data="";next.photo_url="";next.photo_pending=false;});});}));
    host.append(legacyRow);
   }
   photos.forEach(function(photo,index){
    var row=hbEl("div");row.style.cssText="border-top:1px solid #b49a63;padding:12px 0";
    var img=hbEl("img");img.alt=record.title+" "+kindLabels[photo.kind];img.style.cssText="width:100%;max-height:280px;object-fit:contain;background:transparent;cursor:zoom-in";
    privateUrl(photo.path).then(function(url){if(url){img.src=url;img.onclick=function(){viewPhoto(url);};}else img.alt="Photograph unavailable";});
    var label=hbEl("p","hint",kindLabels[photo.kind]+(photo.primary?" · Cover":""));
    var kindSelect=hbEl("select");kindSelect.setAttribute("aria-label","Photograph type");Object.keys(kindLabels).forEach(function(k){var o=hbEl("option",null,kindLabels[k]);o.value=k;o.selected=k===photo.kind;kindSelect.append(o);});
    kindSelect.onchange=function(){act("Saving type…",async function(){var next=photosOf(record.content);next[index].kind=kindSelect.value;await savePhotos(record,next);});};
    var controls=hbEl("div");controls.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px";
    if(!photo.primary)controls.append(hbButton("Make cover",function(){act("Saving cover…",async function(){var next=photosOf(record.content);next.forEach(function(p){p.primary=false;});next[index].primary=true;await savePhotos(record,next);});}));
    if(index>0)controls.append(hbButton("Earlier",function(){act("Reordering…",async function(){var next=photosOf(record.content),tmp=next[index-1];next[index-1]=next[index];next[index]=tmp;await savePhotos(record,next);});}));
    if(index<photos.length-1)controls.append(hbButton("Later",function(){act("Reordering…",async function(){var next=photosOf(record.content),tmp=next[index+1];next[index+1]=next[index];next[index]=tmp;await savePhotos(record,next);});}));
    var replaceLabel=hbEl("label",null,"Replace ");var replace=hbEl("input");replace.type="file";replace.accept="image/*";replace.setAttribute("aria-label","Replace photograph");
    replace.onchange=function(){var file=replace.files&&replace.files[0];if(!file)return;act("Replacing…",async function(){var fresh=await uploadPhoto(record,file,photo.kind);var next=photosOf(record.content);fresh.primary=next[index].primary;fresh.sort=next[index].sort;var oldPath=next[index].path;next[index]=fresh;try{await savePhotos(record,next);}catch(e){await db.storage.from("habitat-private").remove([fresh.path]);throw e;}await db.storage.from("habitat-private").remove([oldPath]);window._apothecaryUrls.delete(oldPath);});};
    replaceLabel.append(replace);controls.append(replaceLabel);
    controls.append(hbButton("Remove",function(){if(!window.confirm("Remove this photograph?"))return;act("Removing…",async function(){var next=photosOf(record.content),removed=next.splice(index,1)[0];await savePhotos(record,next);await db.storage.from("habitat-private").remove([removed.path]);window._apothecaryUrls.delete(removed.path);});}));
    row.append(img,label,kindSelect,controls);host.append(row);
   });
  }
  draw();
 }
 function edit(record){var c=record?record.content:{},f=openForm(record?"Edit supplement":"Add supplement",'<label>Name<input name="title" required></label><label>Brand<input name="brand"></label><label>Category<input name="supplement_category"></label><label>Label dose<input name="label_dose"></label><label>Inventory status<input name="status"></label><label>Routine window (reference only)<input name="routine_window"></label><label>Purpose<textarea name="purpose"></textarea></label><label>Safety notes<textarea name="safety_notes"></textarea></label><label>Notes<textarea name="notes"></textarea></label><label>Product photo URL<input name="photo_url" type="url"></label><p class="hint">Use Photographs on the supplement card to upload front, back and Supplement Facts images from your photo library.</p><button class="btn" type="submit">Save</button>',true);
 if(!f||!f.elements)return;
 f.elements.title.value=record?record.title:"";["brand","supplement_category","label_dose","status","routine_window","purpose","safety_notes","notes","photo_url"].forEach(function(k){f.elements[k].value=c[k]||"";});
 f.onsubmit=async function(e){e.preventDefault();if(!current())return;var d=new FormData(f),next=Object.assign({},c,{category:"Apothecary"});["brand","supplement_category","label_dose","status","routine_window","purpose","safety_notes","notes","photo_url"].forEach(function(k){next[k]=String(d.get(k)||"");});var payload={title:String(d.get("title")),content:next};var w=record?await db.from("private_space_records").update(payload).eq("space_id",space).eq("id",record.id):await db.from("private_space_records").insert(Object.assign({space_id:space},payload));if(w.error){showError("Could not save supplement.");return;}if(current()){f._draftDirty=false;renderResidence();}};
 }

 // Botanical reference shelf: generic catalog only; ownership and notes remain private.
 var botanicalCatalog=[
 ["Amla","Phyllanthus emblica","Powder","#8b8c51","Traditional conditioning and scalp preparations.","Powder mask or oil infusion; hair growth evidence limited.","Patch test; avoid eyes."],
 ["Methi","Trigonella foenum-graecum","Seeds","#b79b55","Traditional slip and conditioning.","Freshly prepared seed gel or mask.","Avoid with legume allergy; discard wet mixtures promptly."],
 ["Hibiscus","Hibiscus sabdariffa","Flowers","#a94d60","Traditional conditioning and softness.","Fresh rinse or mask; verify species on label.","May irritate or stain; patch test."],
 ["Rosemary","Rosmarinus officinalis","Leaves","#687d57","Scalp care; limited hair growth research.","Leaf infusion or carrier-oil infusion; not undiluted essential oil.","Avoid irritated skin and eyes."],
 ["Neem","Azadirachta indica","Powder","#75814b","Traditional scalp cleansing.","Short-contact topical mask.","Do not ingest neem oil; topical irritation possible."],
 ["Tulsi","Ocimum sanctum","Powder","#73834e","Traditional scalp preparations.","Fresh leaf rinse.","Patch test; oral interactions require review."],
 ["Moringa","Moringa oleifera","Powder","#71804a","Traditional conditioning.","Powder mask or seed oil, depending on product.","Verify plant part; patch test."],
 ["Triphala","Three-fruit blend","Powder","#93724b","Traditional hair and scalp preparations.","Fresh powder mask; oral use requires separate review.","May cause digestive effects; check ingredients."],
 ["Shatavari","Asparagus racemosus","Powder","#c2a77e","Hair-specific evidence is limited.","No established hair preparation.","Review oral use and allergy risks with clinician."],
 ["Cloves","Syzygium aromaticum","Buds","#79503b","Traditional aromatic scalp preparations.","Avoid concentrated clove oil; no established hair dose.","Eugenol can irritate or sensitize skin."],
 ["Star Anise","Illicium verum","Pods","#926647","Aromatic use; limited hair evidence.","No established hair preparation.","Verify food-grade Chinese star anise; toxic lookalikes exist."],
 ["Vanilla","Vanilla planifolia","Beans","#684a38","Fragrance; no established hair growth benefit.","Fragrance in suitable formulation.","Patch test; avoid irritating extracts."],
 ["MSM","Methylsulfonylmethane","Powder","#f4f0e7","Non-botanical sulfur-containing compound; hair growth evidence limited.","Follow product instructions; review intended use with clinician.","Check product purity and interactions before oral use."],
 ["Psyllium Husk","Plantago ovata","Husk","#c5b38e","Digestive soluble fiber; no established hair benefit.","Oral use according to product label with adequate water.","Never swallow dry; medication spacing and swallowing risks require review."]
 ];
 var botanicalShelf=hbEl("section","botanical-shelf");
 botanicalShelf.style.cssText="margin:20px 0 28px";
 var shelfTitle=hbEl("h3","hb-title","The Botanical Cabinet");
 botanicalShelf.append(shelfTitle,hbEl("p","hint","Materia medica · select a plant to explore its profile"));
 var botanicalGrid=hbEl("div","apothecary-cabinet");botanicalShelf.append(botanicalGrid);
 var botanicalRecords=(rr.data||[]).filter(function(r){return r.content&&r.content.botanical_key;});
 var register=hbButton("Register collection",function(){var f=openForm("Register botanical inventory",'<div data-register-botanicals></div><button class="btn" type="submit">Save selected jars</button>',true);if(!f)return;var host=f.querySelector("[data-register-botanicals]");var pending=botanicalCatalog.filter(function(p){return !p[7]&&!botanicalRecords.some(function(r){return r.content.botanical_key===p[0];});});if(!pending.length){host.append(hbEl("p","hint","All reference botanicals are already registered."));return;}pending.forEach(function(p){var row=hbEl("div"),check=hbEl("input"),label=hbEl("label",null,p[0]),purpose=hbEl("input");check.type="checkbox";check.setAttribute("aria-label","Register "+p[0]);purpose.placeholder="Reason for purchase (optional)";purpose.setAttribute("aria-label",p[0]+" purchase intention");row.append(check,label,purpose);host.append(row);p._registerControls=[check,purpose];});f.onsubmit=async function(e){e.preventDefault();if(!current()||f._saving)return;var chosen=pending.filter(function(p){return p._registerControls[0].checked;});if(!chosen.length)return;f._saving=true;var payload=chosen.map(function(p){return {space_id:space,title:p[0],content:{category:"Apothecary",botanical_key:p[0],supplement_category:"Botanical",status:"In collection",purpose:p._registerControls[1].value,safety_notes:p[6]}};});var w=await db.from("private_space_records").insert(payload);f._saving=false;if(w.error){showError("Could not register selected jars.");return;}if(current()){f._draftDirty=false;renderResidence();}};});botanicalShelf.insertBefore(register,botanicalGrid);

 function botanicalProfile(plant){
  var existing=botanicalRecords.find(function(r){return r.content.botanical_key===plant[0];});
  var f=openForm(plant[0],'<div data-botanical-profile></div><button class="btn ghost" type="button" data-close-form>Done</button>',true);if(!f)return;
  var host=f.querySelector("[data-botanical-profile]");host.append(makeBotanicalJar(plant[0],plant[3],null,{scientific:plant[1],part:plant[2]}),hbEl("p","hint",plant[1]+" · "+plant[2]+(plant[0]==="MSM"?" · Non-botanical compound":"")+(plant[0]==="Psyllium Husk"?" · Purchase not confirmed":"")));
  jarAlignmentEditor(host,plant[0]);var photoLink=hbEl("a",null,"View botanical photographs");photoLink.href="https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search="+encodeURIComponent(plant[1]);photoLink.target="_blank";photoLink.rel="noopener noreferrer";host.append(photoLink);
  var photo=hbEl("img");photo.alt=plant[0]+" living plant";photo.loading="lazy";photo.referrerPolicy="no-referrer";photo.style.cssText="display:none;width:100%;max-height:210px;object-fit:contain";host.insertBefore(photo,photoLink);
  var taxon=plant[0]==="Hibiscus"?"Hibiscus sabdariffa":plant[1];if(plant[0]!=="Triphala"&&plant[0]!=="MSM"){fetch("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(taxon.replace(/ /g,"_")),{credentials:"omit",referrerPolicy:"no-referrer"}).then(function(r){if(!r.ok)throw Error("Unavailable");return r.json();}).then(function(data){var url=data.thumbnail&&data.thumbnail.source;if(/^https:\/\/upload\.wikimedia\.org\//.test(url||"")&&host.isConnected){photo.onload=function(){photo.style.display="block";};photo.src=url;photoLink.textContent="Photo source and botanical references";if(data.content_urls&&data.content_urls.desktop&&/^https:\/\/en\.wikipedia\.org\//.test(data.content_urls.desktop.page))photoLink.href=data.content_urls.desktop.page;}}).catch(function(){});}
  var tabs=hbEl("div"),panel=hbEl("div");tabs.setAttribute("role","tablist");tabs.style.cssText="display:flex;flex-wrap:wrap;gap:12px;border-bottom:1px solid #b29a66;margin:12px 0";
  var sections=[["Profile",plant[1]+" · "+plant[2]],["Hair & Scalp",plant[0]==="Psyllium Husk"?"No established hair benefit.":plant[4]],["Preparation",plant[5]],["Inventory",existing?[existing.content.status,existing.content.brand,existing.content.purpose].filter(Boolean).join(" · "):"Not yet recorded"],["Safety",plant[6]]];if(plant[0]==="Psyllium Husk")sections.splice(2,0,["Digestive Health",plant[4]]);
  function showTab(i){Array.from(tabs.children).forEach(function(b,j){b.setAttribute("aria-selected",String(i===j));b.style.borderBottom=i===j?"2px solid #b29a66":"2px solid transparent";});panel.replaceChildren(hbEl("h4",null,sections[i][0]),hbEl("p",null,sections[i][1]));}
  sections.forEach(function(pair,i){var b=hbEl("button",null,pair[0]);b.type="button";b.setAttribute("role","tab");b.style.cssText="background:none;border:0;padding:6px 0;color:inherit;font:inherit;cursor:pointer";b.onclick=function(){showTab(i);};tabs.append(b);});panel.setAttribute("role","tabpanel");host.append(tabs,panel);showTab(0);
  host.append(hbEl("p","hint","Traditional uses are not proven treatments. Fresh water-based mixtures can spoil."));
  if(existing){textureEditor(existing,host);host.append(hbButton("Edit private inventory",function(){edit(existing);}));return;}
  var statusSelect=hbEl("select");["In collection","Wishlist","Ordered","Used up"].forEach(function(v){var o=hbEl("option",null,v);o.value=v;statusSelect.append(o);});statusSelect.setAttribute("aria-label","Botanical inventory status");host.append(statusSelect);var add=hbButton("Save to my cabinet",async function(){if(!current())return;add.disabled=true;var w=await db.from("private_space_records").insert({space_id:space,title:plant[0],content:{category:"Apothecary",botanical_key:plant[0],supplement_category:"Botanical",status:statusSelect.value,purpose:"",notes:"",safety_notes:plant[6]}});if(w.error){add.disabled=false;showError("Could not save botanical.");return;}if(current()){f._draftDirty=false;renderResidence();}});host.append(add);
 }
 function jarLabelPrefs(key){try{return JSON.parse(localStorage.getItem("habitat.jar.label."+key)||"null");}catch(e){return null;}}
 function applyJarLabel(wrap,p){var label=wrap.querySelector(".botanical-jar-label");if(!label)return;var x=p?p.x:Number(wrap.dataset.labelX),y=p?p.y:Number(wrap.dataset.labelY),scale=p?p.scale:1;label.style.setProperty("--jar-label-left",(x-23)+"%");label.style.setProperty("--jar-label-right",(77-x)+"%");label.style.setProperty("--jar-label-top",(y-10)+"%");label.style.transform="scale("+scale+")";}
 function jarAlignmentEditor(host,name){
 var jar=host.querySelector(".botanical-jar-real");if(!jar)return;
 var key=jar.dataset.jarKey, panel=hbEl("details","jar-alignment-editor"), summary=hbEl("summary",null,"Adjust label");panel.append(summary);
 var defaults={x:Number(jar.dataset.labelX),y:Number(jar.dataset.labelY),scale:1},saved=jarLabelPrefs(key),p=Object.assign({},saved||defaults),controls={};
 var status=hbEl("p","hint","Drag the lettering on the jar, or use the sliders. Saved on this device.");
 function preview(){applyJarLabel(jar,p);Object.keys(controls).forEach(function(k){controls[k].value=p[k];});}
 [["x","Horizontal",25,75,.25],["y","Vertical",30,80,.25],["scale","Text size",.6,1.4,.02]].forEach(function(spec){var l=hbEl("label",null,spec[1]),input=hbEl("input");input.type="range";input.min=spec[2];input.max=spec[3];input.step=spec[4];input.value=p[spec[0]];input.oninput=function(){p[spec[0]]=Number(input.value);preview();};controls[spec[0]]=input;l.append(input);panel.append(l);});
 var drag=null;jar.addEventListener("pointerdown",function(e){if(!panel.open)return;drag={x:e.clientX,y:e.clientY,px:p.x,py:p.y};jar.setPointerCapture(e.pointerId);e.preventDefault();});jar.addEventListener("pointermove",function(e){if(!drag)return;var r=jar.getBoundingClientRect();p.x=Math.max(25,Math.min(75,drag.px+100*(e.clientX-drag.x)/r.width));p.y=Math.max(30,Math.min(80,drag.py+100*(e.clientY-drag.y)/r.height));preview();});["pointerup","pointercancel"].forEach(function(event){jar.addEventListener(event,function(){drag=null;});});
 panel.ontoggle=function(){jar.style.touchAction=panel.open?"none":"";jar.style.cursor=panel.open?"move":"";if(!panel.open){p=Object.assign({},jarLabelPrefs(key)||defaults);preview();}};
 function refreshAll(){document.querySelectorAll(".botanical-jar-real[data-jar-key]").forEach(function(w){if(w.dataset.jarKey===key)applyJarLabel(w,jarLabelPrefs(key));});}
 function action(title,fn){var b=hbEl("button","btn ghost",title);b.type="button";b.onclick=fn;return b;}
 panel.append(action("Save alignment",function(){try{localStorage.setItem("habitat.jar.label."+key,JSON.stringify(p));refreshAll();status.textContent="Alignment saved on this device.";}catch(e){status.textContent="Unable to save alignment on this device.";}}),action("Reset",function(){p=Object.assign({},defaults);try{localStorage.removeItem("habitat.jar.label."+key);refreshAll();status.textContent="Default alignment restored.";}catch(e){status.textContent="Unable to reset saved alignment.";}preview();}),status);host.append(panel);
 }
 function makeBotanicalJar(name,color,texture,meta){
  meta=meta||{};var key=String(name||"").toLowerCase().replace(/[^a-z]+/g,"-").replace(/^-|-$/g,"");
  var form=String(meta.form||meta.part||"").toLowerCase();
  var formKey=/crystal/.test(form)?"msm":/flower/.test(form)?"hibiscus":/leaf|leaves/.test(form)?"form-leaves":/seed/.test(form)?"methi":/root/.test(form)?"form-roots":/pod|bean/.test(form)?"form-pods":/spice|bud/.test(form)?"cloves":"shatavari";
  var art=(window.BOTANICAL_JARS||{})[key]||(window.BOTANICAL_JARS||{})[formKey];
  var wrap=hbEl("span","botanical-jar-real");wrap.setAttribute("aria-hidden","true");
  if(art){var img=hbEl("img");img.src=art;img.alt="";img.loading="lazy";wrap.append(img);
}
  if(/^blob:/.test(texture||"")){var tex=hbEl("img","botanical-jar-texture");tex.src=texture;tex.alt="";tex.onerror=function(){tex.remove();};wrap.append(tex);}
  if(/^#[0-9a-f]{6}$/i.test(color||"")&&meta.tint){var tint=hbEl("span","botanical-jar-tint");tint.style.background=color;wrap.append(tint);}
  var label=hbEl("span","botanical-jar-label");
  // Optical label centers estimated from the original cabinet screenshots.
  var labelCenters={"amla":[47,59],"methi":[48,59],"hibiscus":[59,54],"rosemary":[53,59],"neem":[49,59],"tulsi":[59,59],"moringa":[50,59],"triphala":[48,59],"shatavari":[61,59],"cloves":[45,60],"star-anise":[50,58],"vanilla":[55,58],"msm":[58,60],"psyllium-husk":[59,58]};
  var center=labelCenters[key]||[50,59.5];
  label.style.setProperty("--jar-label-left",(center[0]-23)+"%");
  label.style.setProperty("--jar-label-right",(77-center[0])+"%");
  label.style.setProperty("--jar-label-top",(center[1]-10)+"%");
  var displayName=String(name||"Your Herb").toUpperCase();
  var longestWord=Math.max.apply(null,displayName.split(/\s+/).map(function(w){return w.length;}));
  label.style.setProperty("--jar-name-size",Math.max(5.2,Math.min(11,58/longestWord))+"cqw");
  if(meta.scientific)label.style.setProperty("--jar-sci-size",Math.max(4.1,Math.min(6.4,86/String(meta.scientific).length))+"cqw");
  label.append(hbEl("strong",null,displayName));
  if(meta.scientific)label.append(hbEl("em",null,meta.scientific));
  if(meta.part||meta.form)label.append(hbEl("small",null,meta.part||meta.form));
  wrap.append(label);wrap.dataset.jarKey=key;wrap.dataset.labelX=center[0];wrap.dataset.labelY=center[1];applyJarLabel(wrap,jarLabelPrefs(key));return wrap;
 }
 function textureEditor(record,host){var label=hbEl("label",null,"Photograph of actual herb contents"),picker=hbEl("input");picker.type="file";picker.accept="image/*";label.append(picker);host.append(label,hbEl("p","hint","Use a close-up of the dried herb or powder, without packaging. The image stays in private storage."));picker.onchange=async function(){var file=picker.files&&picker.files[0];if(!file||!current())return;picker.disabled=true;var fresh;try{fresh=await uploadPhoto(record,file,"other");var old=record.content.texture_path;await saveContent(record,function(next){next.texture_path=fresh.path;});if(old&&old!==fresh.path){await db.storage.from("habitat-private").remove([old]);window._apothecaryUrls.delete(old);}if(current())renderResidence();}catch(e){if(fresh)await db.storage.from("habitat-private").remove([fresh.path]);picker.disabled=false;showError("Could not save herb texture.");}};}
 function customProfile(record){var c=record.content||{},f=openForm(record.title,'<div data-custom-profile></div><button class="btn ghost" type="button" data-close-form>Done</button>',true);if(!f)return;var host=f.querySelector("[data-custom-profile]");host.append(makeBotanicalJar(record.title,c.color,null,{scientific:c.scientific,part:c.part,form:c.form,tint:true}),hbEl("p","hint",[c.scientific,c.part,c.status].filter(Boolean).join(" · ")));jarAlignmentEditor(host,record.title);if(/^https:\/\//i.test(c.plant_photo||"")){var img=hbEl("img");img.src=c.plant_photo;img.alt=record.title+" botanical photograph";img.referrerPolicy="no-referrer";img.style.cssText="width:100%;max-height:200px;object-fit:contain";img.onerror=function(){img.replaceWith(hbEl("p","hint","Plant photograph unavailable"));};host.append(img);} [["Purchase intention",c.purpose],["Hair & other uses",c.uses],["Preparation",c.preparation],["Safety",c.safety_notes],["Inventory",[c.brand,c.quantity,c.acquired].filter(Boolean).join(" · ")]].forEach(function(p){host.append(hbEl("h4",null,p[0]),hbEl("p",null,p[1]||"Not recorded"));});textureEditor(record,host);host.append(hbButton("Edit jar",function(){customJar(record);}),hbButton("Packaging photographs",function(){manager(record);}));}
 function customJar(record){
 var c=record?record.content:{},f=openForm(record?"Edit botanical jar":"Create a jar",'<label>Botanical name<input name="title" required></label><label>Scientific name<input name="scientific"></label><label>Ingredient form<select name="form"><option value="powder">Powder</option><option value="crystals">Crystals</option><option value="dried flowers">Dried flowers</option><option value="leaves">Leaves</option><option value="seeds">Seeds</option><option value="roots">Roots</option><option value="pods">Pods</option><option value="whole spice">Whole spice</option></select></label><label>Label form text<input name="part" placeholder="Powder, Seeds, Leaves…"></label><label>Contents color<input type="color" name="color" value="#8b805b"></label><label>Brand<input name="brand"></label><label>Quantity<input name="quantity"></label><label>Acquired<input type="date" name="acquired"></label><label>Reason for purchase<textarea name="purpose"></textarea></label><label>Hair and other uses<textarea name="uses"></textarea></label><label>Preparation<textarea name="preparation"></textarea></label><label>Safety notes<textarea name="safety_notes"></textarea></label><label>Plant photograph URL<input type="url" name="plant_photo"></label><button class="btn" type="submit">Save jar</button>',true);
 if(!f||!f.elements)return;f.elements.title.value=record?record.title:"";var fields=["scientific","part","form","color","brand","quantity","acquired","purpose","uses","preparation","safety_notes","plant_photo"];fields.forEach(function(k){if(c[k])f.elements[k].value=c[k];});var preview=hbEl("div");preview.setAttribute("aria-label","Jar preview");f.prepend(preview);function redrawJar(){preview.replaceChildren(makeBotanicalJar(f.elements.title.value,f.elements.color.value,null,{scientific:f.elements.scientific.value,part:f.elements.part.value||f.elements.form.value,form:f.elements.form.value,tint:true}));}["title","scientific","part","form","color"].forEach(function(k){f.elements[k].addEventListener("input",redrawJar);f.elements[k].addEventListener("change",redrawJar);});redrawJar();
 f.onsubmit=async function(e){e.preventDefault();if(!current())return;var d=new FormData(f),name=String(d.get("title")||"").trim();if(!name)return;var key=record?c.botanical_key:"custom-"+(crypto.randomUUID?crypto.randomUUID():Date.now());var next=Object.assign({},c,{category:"Apothecary",botanical_key:key,custom_botanical:true,supplement_category:"Botanical",status:c.status||"In collection"});fields.forEach(function(k){next[k]=String(d.get(k)||"");});var payload={title:name,content:next};var submit=f.querySelector('[type="submit"]');if(submit)submit.disabled=true;var w=record?await db.from("private_space_records").update(payload).eq("space_id",space).eq("id",record.id):await db.from("private_space_records").insert(Object.assign({space_id:space},payload));if(w.error){if(submit)submit.disabled=false;showError("Could not save jar.");return;}if(current()){f._draftDirty=false;renderResidence();}};
 }
 botanicalRecords.filter(function(r){return r.content.custom_botanical;}).forEach(function(r){var c=r.content;botanicalCatalog.push([r.title,c.scientific||"Scientific name not recorded",c.part||"Form not recorded",/^#[0-9a-f]{6}$/i.test(c.color)?c.color:"#8b805b",c.uses||"Not recorded",c.preparation||"Not recorded",c.safety_notes||"Safety not reviewed",r]);});
 botanicalShelf.insertBefore(hbButton("+ Create a Jar",function(){customJar(null);}),botanicalGrid);
 botanicalCatalog.forEach(function(plant){
  var card=hbEl("article","apothecary-compartment"),button=hbEl("button","apothecary-display");button.type="button";button.setAttribute("aria-label","Open botanical profile: "+plant[0]);button.onclick=function(){if(current()){if(plant[7])customProfile(plant[7]);else botanicalProfile(plant);}};
  var jarView=makeBotanicalJar(plant[0],plant[3],null,{scientific:plant[1],part:plant[2],form:plant[7]&&plant[7].content.form,tint:!!plant[7]});button.append(jarView);var owned=plant[7]||botanicalRecords.find(function(r){return r.content.botanical_key===plant[0];});if(owned&&owned.content.texture_path)privateUrl(owned.content.texture_path).then(function(url){if(url&&current()&&jarView.isConnected)jarView.replaceWith(makeBotanicalJar(plant[0],plant[3],url,{scientific:plant[1],part:plant[2],form:plant[7]&&plant[7].content.form,tint:!!plant[7]}));});card.append(button);botanicalGrid.append(card);
 });
 var lab=hbEl("section","botanical-lab");lab.append(hbEl("h3","hb-title","Formulation Notebook"),hbEl("p","hint","Record experimental hair preparations, not prescribed treatments."));
 var formulas=(rr.data||[]).filter(function(r){return r.content&&r.content.botanical_formula;});
 function formulaEdit(record){var c=record?record.content:{},f=openForm(record?"Edit formulation":"New formulation",'<label>Formula name<input name="title" required></label><label>Ingredients and quantities<textarea name="ingredients" required></textarea></label><label>Preparation and intended use<textarea name="method"></textarea></label><label>Patch test and observations<textarea name="observations"></textarea></label><button class="btn" type="submit">Save formulation</button>',true);if(!f||!f.elements)return;f.elements.title.value=record?record.title:"";["ingredients","method","observations"].forEach(function(k){f.elements[k].value=c[k]||"";});f.onsubmit=async function(e){e.preventDefault();if(!current())return;var d=new FormData(f),payload={title:String(d.get("title")),content:Object.assign({},c,{category:"Apothecary",botanical_formula:true,ingredients:String(d.get("ingredients")),method:String(d.get("method")),observations:String(d.get("observations"))})};var w=record?await db.from("private_space_records").update(payload).eq("space_id",space).eq("id",record.id):await db.from("private_space_records").insert(Object.assign({space_id:space},payload));if(w.error){showError("Could not save formulation.");return;}if(current()){f._draftDirty=false;renderResidence();}};}
 formulas.forEach(function(r){lab.append(hbButton(r.title,function(){formulaEdit(r);}));});lab.append(hbButton("New formulation",function(){formulaEdit(null);}),hbEl("p","hint","Avoid applying concentrated essential oils or untested mixtures to irritated skin. Water-based homemade preparations can spoil."));botanicalShelf.append(lab);
 section.append(botanicalShelf);

 section.append(hbButton("+ Add supplement",function(){edit(null);}));
 var grid=hbEl("div","apothecary-cabinet");section.append(grid);var counter=hbEl("div","apothecary-counter");counter.append(hbEl("span",null,"The Cabinet Ledger"),hbEl("small",null,(rr.data||[]).length+" preparations"));section.append(counter);
 var search=hbEl("input");search.type="search";search.placeholder="Find a supplement";search.setAttribute("aria-label","Find a supplement");section.insertBefore(search,grid);search.oninput=function(){grid.querySelectorAll(".apothecary-compartment").forEach(function(card){card.hidden=!card.textContent.toLowerCase().includes(search.value.toLowerCase());});};
 (rr.data||[]).filter(function(r){return !(r.content&&(r.content.botanical_key||r.content.botanical_formula));}).forEach(function(r){var c=r.content||{},card=hbEl("article","apothecary-compartment"),b=hbEl("div","cb");card.dataset.recordId=r.id;var display=hbEl("button","apothecary-display");display.type="button";display.setAttribute("aria-label","Open "+r.title);display.onclick=function(){if(!current())return;detail.open=!detail.open;display.setAttribute("aria-expanded",String(detail.open));};display.setAttribute("aria-expanded","false");card.append(display);
  var cover=coverOf(c),legacy=legacyPhoto(c),photos=photosOf(c);
  if(cover){var img=hbEl("img");img.alt=r.title;img.loading="lazy";shelfPackshot(img);img.style.cssText="width:100%;height:150px;object-fit:contain;background:transparent;cursor:zoom-in";privateUrl(cover.path).then(function(url){if(url&&current()){img.src=url;}else if(current()){img.remove();display.append(hbEl("span","apothecary-missing","Photograph unavailable"));}});display.append(img);}
  else if(legacy){var legacyImg=hbEl("img");shelfPackshot(legacyImg);legacyImg.src=legacy;legacyImg.alt=r.title;legacyImg.loading="lazy";legacyImg.referrerPolicy="no-referrer";legacyImg.style.cssText="width:100%;height:150px;object-fit:contain;background:transparent;cursor:zoom-in";legacyImg.onerror=function(){legacyImg.remove();card.prepend(hbEl("p","hint","Photo unavailable"));};display.append(legacyImg);}
  else display.append(hbEl("span","apothecary-missing","Photograph pending"));
  display.append(hbEl("span","apothecary-name",r.title));var detail=hbEl("details","apothecary-detail");detail.append(hbEl("summary","apothecary-detail-label","Product information"));detail.ontoggle=function(){display.setAttribute("aria-expanded",String(detail.open));};b.append(hbEl("p","hint",[c.brand,c.status].filter(Boolean).join(" · ")),hbEl("p",null,c.label_dose||"Label dose not recorded"));
  if(photos.length||legacy)b.append(hbEl("p","hint",(photos.length+(legacy?1:0))+" photograph"+(photos.length+(legacy?1:0)===1?"":"s")));
  var details=hbEl("details"),summary=hbEl("summary",null,"Details");details.append(summary);[c.supplement_category,c.purpose,c.safety_notes,c.notes].filter(Boolean).forEach(function(t){details.append(hbEl("p",null,t));});
  if(/D3/i.test(r.title))details.append(hbEl("p","hint","Formulation check: pictured sugar-free bottle and Supplement Facts with added sugar may differ; dosage not verified for the current bottle."));
  var actions=hbEl("div");actions.style.cssText="display:flex;flex-wrap:wrap;gap:8px";actions.append(hbButton("Photographs",function(){manager(r);}),hbButton("Edit",function(){edit(r);}));
  b.append(details,actions);detail.append(b);card.append(detail);grid.append(card);});
}
async function renderResidence(){
 if(activeTab()==="residence-apothecary"){
  var ar=el("residence-content-apothecary"),au=user&&user.id,ag=loadGeneration;if(!ar||!au)return;
  ar.replaceChildren();var back=document.createElement("button");back.type="button";back.className="personal-residence-return";back.textContent="← The Residence";back.onclick=function(){el("tabbtn-residence").click();};ar.append(back);
  return renderApothecary(ar,au,function(){return user&&user.id===au&&loadGeneration===ag&&activeTab()==="residence-apothecary";});
 }
 if(activeTab()==="residence-health-wellness"&&typeof renderHealthBinder==="function")return renderHealthBinder();
 if(activeTab()==="residence-heirloom"){
  var heirloomRoot=el("residence-content-heirloom"),heirloomUid=user&&user.id,heirloomGeneration=loadGeneration;
  if(!heirloomRoot||!heirloomUid)return;
  if(typeof renderFamilyHistoryRoom!=="function"){
   heirloomRoot.replaceChildren();
   var heirloomStatus=document.createElement("p");heirloomStatus.setAttribute("role","status");heirloomStatus.textContent="Family History is unavailable right now. Please reload THE HABITAT and try again.";heirloomRoot.append(heirloomStatus);return;
  }
  return renderFamilyHistoryRoom(heirloomRoot,heirloomUid,"residence-heirloom",function(){return user&&user.id===heirloomUid&&heirloomGeneration===loadGeneration&&activeTab()==="residence-heirloom";});
 }
 var tab=activeTab(), area=residenceAreas.find(function(x){return tab==="residence-"+x[0];});
 if(!area||!user)return;
 var root=el("residence-content-"+area[0]);if(!root)return;
 var uid=user.id,generation=loadGeneration;
 function current(){return user&&user.id===uid&&generation===loadGeneration&&activeTab()===tab;}
 root.replaceChildren();var status=document.createElement("p");status.setAttribute("role","status");status.textContent="Loading…";root.append(status);
 var shared=["bayou-blend","home-management"].includes(area[0]);var res=await db.from("private_spaces").select("id,owner_id").eq("residence_area",area[0]);
 if(!current())return;
 if(res.error){status.textContent="Could not load privacy status.";return;}
 var own=res.data.find(function(x){return x.owner_id===uid;}),peer=res.data.find(function(x){return x.owner_id!==uid;});var existing=shared?(own||peer):residenceChoice[tab]==="own"?own:residenceChoice[tab]==="peer"?peer:(own||peer);
 if(!shared&&peer){var select=document.createElement("select");select.setAttribute("aria-label","Choose space");[["own","My space"],["peer","Shared with me"]].forEach(function(o){var option=document.createElement("option");option.value=o[0];option.textContent=o[1];select.append(option);});select.value=existing&&existing.owner_id!==uid?"peer":"own";select.onchange=function(){residenceChoice[tab]=select.value;renderResidence();};root.append(select);}
 if(shared&&!existing){status.textContent="This shared area is unavailable. Please check Settings.";return;}
 status.textContent="";
 if(area[0]==="home-management"&&existing&&typeof renderHomeManagement==="function"){return renderHomeManagement(root,existing.id,uid,current);}
 if(area[0]==="personal-routines"){
  var roomNav=document.createElement("nav");roomNav.className="personal-room-nav";roomNav.setAttribute("aria-label","Personal care rooms");
  var residenceReturn=document.createElement("button");residenceReturn.type="button";residenceReturn.className="personal-residence-return";residenceReturn.textContent="← The Residence";residenceReturn.onclick=function(){var target=el("tabbtn-residence");if(target)target.click();};roomNav.append(residenceReturn);
  root.append(roomNav);
  await renderVanity(root,uid,current);
  return;

 }
 if(!current())return;
 var labels={"health-wellness":"record","heirloom":"family entry","bayou-blend":"recipe","home-management":"item","personal-routines":"entry"};
 var add=document.createElement("button");add.className="btn";add.type="button";add.textContent="+ Add "+labels[area[0]];
 add.onclick=async function(){
 if(!current())return;
 if(existing){editResidenceRecord(existing.id,null,uid,tab);return;}
 add.disabled=true;
 var write=await db.from("private_spaces").upsert({owner_id:uid,title:area[1],residence_area:area[0]},{onConflict:"owner_id,residence_area",ignoreDuplicates:true}).select("id").maybeSingle();
 if(!current())return;
 if(!write.error&&!write.data)write=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area",area[0]).single();
 if(!current())return;
 add.disabled=false;
 if(write.error||!write.data){status.textContent="Could not start this entry. Please try again.";return;}
 existing=write.data;residenceChoice[tab]="own";editResidenceRecord(existing.id,null,uid,tab);
 };
 if(area[0]!=="personal-routines")root.append(add);
 if(!existing){if(area[0]!=="personal-routines")status.textContent="No entries yet.";return;}
 var records=await db.from("private_space_records").select("id,title,content").eq("space_id",existing.id).order("created_at",{ascending:false});
 if(!current())return;if(records.error){status.textContent="Could not load records.";return;}
 if(!records.data.length){if(area[0]!=="personal-routines")status.textContent="No entries yet.";return;}
 var grid=document.createElement("div");grid.style.cssText="display:grid;gap:12px;margin-top:16px";root.append(grid);
 records.data.filter(function(record){return !(area[0]==="personal-routines"&&(record.content||{}).category==="Vanity");}).forEach(function(record){var card=document.createElement("article");card.className="typecard";var b=document.createElement("div");b.className="cb";var h=document.createElement("h3");var titleButton=document.createElement("button");titleButton.type="button";titleButton.style.cssText="font:inherit;color:inherit;background:none;border:0;padding:0;text-align:left;cursor:pointer";titleButton.textContent=record.title;h.append(titleButton);var category=document.createElement("p");category.textContent=(record.content&&record.content.category)||"";var m=document.createElement("details");m.className="quiet-edit";var t=document.createElement("summary");t.textContent="⋯";t.setAttribute("aria-label","Record options");var edit=document.createElement("button");edit.type="button";edit.className="btn ghost";edit.textContent="Edit";edit.onclick=function(){m.open=false;if(current())editResidenceRecord(existing.id,record,uid,tab);};var del=document.createElement("button");del.type="button";del.className="btn ghost";del.textContent="Delete";del.onclick=async function(){m.open=false;if(!current()||!window.confirm("Delete this record?"))return;var r=await db.from("private_space_records").delete().eq("id",record.id).eq("space_id",existing.id).select("id").single();if(!current())return;if(r.error){status.textContent="Could not delete record. Remove its attachments first, if any.";return;}renderResidence();};m.append(t,edit,del);titleButton.onclick=function(){if(current())readResidenceRecord(existing.id,record,uid,tab);};b.append(h);if(category.textContent)b.append(category);if(record.content&&record.content.reminder_date){var due=document.createElement("p");due.className="hint";due.textContent="Pulse reminder · "+record.content.reminder_date;b.append(due);}b.append(m);card.append(b);grid.append(card);});
}
function editResidenceRecord(space,record,uid,tab){
 if(!user||user.id!==uid||activeTab()!==tab)return;
 var canDate=["residence-home-management","residence-bayou-blend"].includes(tab);var f=openForm(record?"Edit record":"Add record",'<label>Title<input name="title" required maxlength="200" autocomplete="off"></label><label>Category<input name="category" maxlength="100" autocomplete="off"></label><label>Notes<textarea name="notes" rows="8" autocomplete="off"></textarea></label>'+(canDate?'<label>Pulse reminder date<input type="date" name="reminder_date"></label><p class="hint">Choose a date for this task or restock reminder. Clear it to stop future reminders.</p>':'')+'<button type="submit" class="btn">Save record</button>',true);
 if(record){f.elements.title.value=record.title||"";f.elements.category.value=(record.content&&record.content.category)||"";f.elements.notes.value=(record.content&&record.content.notes)||"";if(canDate)f.elements.reminder_date.value=(record.content&&record.content.reminder_date)||"";}
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
 if(record)mountResidenceAttachments(f,record.id,uid,tab);else{var hint=document.createElement("p");hint.className="hint";hint.textContent="Save this record first to attach files.";f.querySelector("[data-editor-save]").before(hint);}
 f.addEventListener("submit",async function(e){e.preventDefault();if(f._saving||!user||user.id!==uid||activeTab()!==tab)return;var title=formVal(f,"title");if(!title)return;f._saving=true;var content=Object.assign({},record&&record.content||{},{category:formVal(f,"category"),notes:formVal(f,"notes")});if(canDate)content.reminder_date=formVal(f,"reminder_date")||null;var payload={title:title,content:content};var r=record?await db.from("private_space_records").update(payload).eq("id",record.id).eq("space_id",space).select("id").single():await db.from("private_space_records").insert(Object.assign({space_id:space},payload)).select("id").single();f._saving=false;if(!user||user.id!==uid||activeTab()!==tab||!f.isConnected||el("formOverlay").hidden)return;if(r.error){showError("Could not save private record.");return;}closeOv("formOverlay");renderResidence();});
}

function renderSettingsControls(){
 var form=el("settingsAccountForm");if(!form||!user)return;
 var uid=user.id;function current(){return user&&user.id===uid&&activeTab()==="settings";}
 el("settingsAccountEmail").textContent=user.email||"";
 el("settingsRole").textContent=isAdmin?"Admin":"Team";
 if(document.activeElement!==form.elements.displayName)form.elements.displayName.value=profile&&profile.display_name||"";
 form.onsubmit=async function(e){e.preventDefault();if(!current())return;var name=form.elements.displayName.value.trim();if(!name)return;var status=el("settingsAccountStatus"),btn=form.querySelector("button");btn.disabled=true;var r=await db.from("profiles").update({display_name:name}).eq("id",uid).select("display_name").single();btn.disabled=false;if(!current())return;if(r.error){status.textContent="Could not update profile.";return;}profile.display_name=r.data.display_name;applyRole();status.textContent="Display name saved.";};
 var password=el("settingsPasswordForm");password.onsubmit=async function(e){e.preventDefault();if(!current())return;var status=el("settingsPasswordStatus"),btn=password.querySelector("button");if(password.elements.newPassword.value!==password.elements.confirmPassword.value){status.textContent="Passwords do not match.";return;}btn.disabled=true;var r=await db.auth.updateUser({password:password.elements.newPassword.value});password.reset();btn.disabled=false;if(!current())return;status.textContent=r.error?"Password could not be changed. You may need to sign in again.":"Password updated.";};
 var resume=el("settingsResume");try{resume.checked=localStorage.getItem("habitat-resume:"+uid)!=="off";}catch(_){resume.checked=true;}resume.onchange=function(){try{localStorage.setItem("habitat-resume:"+uid,resume.checked?"on":"off");el("settingsPreferenceStatus").textContent="Saved on this device.";}catch(_){el("settingsPreferenceStatus").textContent="Could not save preference.";}}; 
 var exportBtn=el("settingsExport");exportBtn.onclick=async function(){if(!current())return;var status=el("settingsExportStatus");exportBtn.disabled=true;var r=await db.from("private_spaces").select("title,residence_area,created_at,updated_at").eq("owner_id",uid);exportBtn.disabled=false;if(!current())return;if(r.error){status.textContent="Could not export private-space index.";return;}var url=URL.createObjectURL(new Blob([JSON.stringify({spaces:r.data.filter(function(x){return !["bayou-blend","home-management"].includes(x.residence_area);})},null,2)],{type:"application/json"}));var a=document.createElement("a");a.href=url;a.download="habitat-private-space-index.json";a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);status.textContent="Private-space index exported.";};
}

async function renderResidencePrivacy(){
 var root=el("residencePrivacyList");if(!root||!user)return;
 var uid=user.id;root.replaceChildren();var r=await db.rpc("residence_privacy_status");if(!user||user.id!==uid||activeTab()!=="settings")return;
 if(r.error){root.textContent="Could not load privacy settings.";return;}
 var items=r.data.slice();residenceAreas.forEach(function(a){if(!items.some(function(x){return x.residence_area===a[0];}))items.push({space_id:null,title:a[1],residence_area:a[0],shared:false});});
 items.forEach(function(item){var row=document.createElement("div");row.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #75634655";var name=document.createElement("span");name.textContent=item.title;var btn=document.createElement("button");btn.type="button";btn.className="btn ghost";var managed=!item.space_id&&["bayou-blend","home-management"].includes(item.residence_area);btn.textContent=managed?"Managed by owner":item.shared?"Shared · Make private":"Private · Share";btn.disabled=managed;
 btn.onclick=async function(){if(!user||user.id!==uid)return;if(!window.confirm(item.shared?"Remove household access to this space?":"Share all current and future records in this space with your household account?"))return;btn.disabled=true;var id=item.space_id;if(!id){var create=await db.from("private_spaces").upsert({owner_id:uid,title:item.title,residence_area:item.residence_area},{onConflict:"owner_id,residence_area",ignoreDuplicates:true}).select("id").maybeSingle();if(!create.error&&!create.data)create=await db.from("private_spaces").select("id").eq("owner_id",uid).eq("residence_area",item.residence_area).single();if(create.error||!create.data){btn.disabled=false;showError("Could not create space.");return;}id=create.data.id;}var result=await db.rpc("set_residence_privacy",{p_space_id:id,p_shared:!item.shared});if(!user||user.id!==uid)return;if(result.error){btn.disabled=false;showError("Could not update privacy.");return;}showError("");renderResidencePrivacy();};row.append(name,btn);root.append(row);});
}

/* Home uses the same navigation path as all department pages. */
document.addEventListener("click",function(e){var b=e.target.closest("[data-home-target]");if(!b||!user)return;var t=el("tabbtn-"+b.dataset.homeTarget);if(t&&!t.hidden){e.preventDefault();t.click();var menu=el("departmentMenu");if(menu){menu.hidden=true;el("departmentToggle").setAttribute("aria-expanded","false");}}});

if(el("habitatBack"))el("habitatBack").addEventListener("click",function(){if(!user||activeTab()==="home")return;function go(){if(!el("viewer").hidden){el("viewerClose").click();return;}if(navStack.length){var top=navStack[navStack.length-1];if(top==="collectionOverlay"&&curCollectionGroup&&el("collectionGroupBack")&&!el("collectionGroupBack").hidden){el("collectionGroupBack").click();return;}closeOv(top);return;}var key=activeTab(),panel=el("tab-"+key),local=panel&&panel.querySelector("[data-habitat-local-back]");if(local&&typeof local._habitatBack==="function"&&local._habitatBack())return;if(key==="residence"){habitatJourney.reset(user.id);navBack=true;try{el("tabbtn-home").click();history.replaceState({habitatWorkspace:"home",habitatJourneyOwner:user.id,habitatJourney:[],habitatTabBack:false},"","#home");}finally{navBack=false;}return;}var previous=habitatJourney.previous(user.id,key,function(k){var t=el("tabbtn-"+k);return !!(t&&!t.hidden&&t.style.display!=="none");});if(previous){var hs=history.state;if(hs&&hs.habitatJourneyOwner===user.id&&hs.habitatWorkspace===key&&!hs.habitatPage&&hs.habitatTabBack&&Array.isArray(hs.habitatJourney)&&hs.habitatJourney[hs.habitatJourney.length-1]===previous){history.back();return;}navBack=true;try{el("tabbtn-"+previous).click();history.replaceState({habitatWorkspace:previous,habitatJourneyOwner:user.id,habitatJourney:habitatJourney.snapshot(user.id),habitatTabBack:false},"","#"+previous);}finally{navBack=false;}return;}var parents={ideabank:"storyboard",music:"storyboard",callsheets:"storyboard",equipment:"storyboard",press:"credentials",brands:"credentials",partnerships:"credentials",casting:"credentials"};var parent=key.indexOf("residence-")===0?"residence":parents[key]||"home";var target=el("tabbtn-"+parent);if(!target||target.hidden||target.style.display==="none")target=el("tabbtn-home");if(target){navBack=true;try{target.click();history.replaceState({habitatWorkspace:activeTab(),habitatJourneyOwner:user.id,habitatJourney:habitatJourney.snapshot(user.id),habitatTabBack:false},"","#"+activeTab());}finally{navBack=false;}}}if(editorHasChanges()){requestEditorExit(go);return;}go();});

function mountResidenceAttachments(form,recordId,uid,tab,readOnly){
 var section=document.createElement("section");var heading=document.createElement("h3");heading.textContent="Attachments";var list=document.createElement("div");var status=document.createElement("p");status.setAttribute("role","status");var picker=document.createElement("input");picker.type="file";picker.setAttribute("aria-label","Choose attachment");var upload=document.createElement("button");upload.type="button";upload.className="btn ghost";upload.textContent="Upload file";section.append(heading,list);if(!readOnly)section.append(picker,upload);section.append(status);var anchor=form.querySelector("[data-editor-save], [data-close-form]");if(anchor)anchor.before(section);else form.append(section);
 var bucket=db.storage.from("habitat-private");var busy=false;
 function current(){return user&&user.id===uid&&activeTab()===tab&&form.isConnected&&!el("formOverlay").hidden&&form._privateMode;}
 function nameOf(n){return n.replace(/^[0-9a-f-]{36}-/i,"");}
 async function refresh(){
 if(!current())return;list.replaceChildren();var all=[],offset=0;
 while(true){var r=await bucket.list(recordId,{limit:100,offset:offset,sortBy:{column:"name",order:"asc"}});if(!current())return;if(r.error){status.textContent="Could not load attachments.";return;}all=all.concat(r.data||[]);if((r.data||[]).length<100)break;offset+=100;}
 all.filter(function(x){return x.id&&x.name;}).forEach(function(x){var row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0";var open=document.createElement("button");open.type="button";open.className="btn ghost";open.textContent=nameOf(x.name);open.setAttribute("aria-label","Download "+nameOf(x.name));open.onclick=async function(){if(!current())return;open.disabled=true;var r=await bucket.download(recordId+"/"+x.name);open.disabled=false;if(!current())return;if(r.error){status.textContent="Could not download file.";return;}var url=URL.createObjectURL(r.data),a=document.createElement("a");a.href=url;a.download=nameOf(x.name);document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);};var menu=document.createElement("details");menu.className="quiet-edit";var t=document.createElement("summary");t.textContent="⋯";t.setAttribute("aria-label","Attachment options");var del=document.createElement("button");del.type="button";del.className="btn ghost";del.textContent="Remove";del.onclick=async function(){menu.open=false;if(!current()||busy||!confirm("Remove this attachment?"))return;busy=true;var r=await bucket.remove([recordId+"/"+x.name]);busy=false;if(!current())return;status.textContent=r.error?"Could not remove attachment.":"Attachment removed.";refresh();};menu.append(t,del);row.append(open);if(!readOnly)row.append(menu);list.append(row);});
 if(!all.length)list.textContent="No attachments yet.";
 }
 upload.onclick=async function(){if(!current()||busy)return;var file=picker.files[0];if(!file){status.textContent="Choose a file first.";return;}if(file.size>20971520){status.textContent="Maximum file size is 20 MB.";return;}var clean=file.name.replace(/[^\p{L}\p{N} ._()-]/gu,"_").slice(0,140)||"attachment";var key=recordId+"/"+crypto.randomUUID()+"-"+clean;busy=true;upload.disabled=true;status.textContent="Uploading…";var r=await bucket.upload(key,file,{upsert:false,contentType:file.type||"application/octet-stream"});busy=false;upload.disabled=false;picker.value="";if(!current())return;status.textContent=r.error?"Could not upload attachment.":"Attachment uploaded.";refresh();};
 refresh();
}

/* Live / Build is presentation state only; existing authorization remains unchanged. */
function setHabitatBuildMode(on){
 var enabled=!!(user&&isAdmin&&on);
 document.body.classList.toggle("habitat-build",enabled);
 document.body.classList.toggle("habitat-edit-tool",enabled);
 document.querySelectorAll("#habitatMode,[data-overlay-mode],[data-build-toolbar]").forEach(function(b){b.hidden=true;});var bt=el("habitatBuildToggle");if(bt){bt.hidden=!(user&&isAdmin);bt.querySelector("span").textContent=enabled?"Live mode":"Build mode";bt.setAttribute("aria-pressed",String(enabled));}
}
function toggleHabitatMode(){if(!user||!isAdmin)return;var next=!document.body.classList.contains("habitat-build");if(editorHasChanges()){requestEditorExit(function(){setHabitatBuildMode(next);});return;}setHabitatBuildMode(next);}
el("habitatMode").addEventListener("click",toggleHabitatMode);var buildToggle=el("habitatBuildToggle");if(buildToggle)buildToggle.addEventListener("click",function(){toggleHabitatMode();var m=el("departmentMenu");if(m)m.hidden=true;});
function ensureOverlayMode(node){return;if(!node||node.querySelector("[data-overlay-mode]"))return;var b=document.createElement("button");b.type="button";b.dataset.overlayMode="";b.className="habitat-overlay-mode";b.hidden=!(user&&isAdmin);var enabled=true;paintHabitatMode(b,enabled);b.setAttribute("aria-pressed",String(enabled));b.onclick=toggleHabitatMode;var heading=node.querySelector(".ovtitle");if(heading)heading.after(b);else node.prepend(b);ensureBuildTools(b);}

function readResidenceRecord(space,record,uid,tab){
 if(!user||user.id!==uid||activeTab()!==tab)return;
 var f=openForm(record.title||"Record",'<article class="residence-reader"><p data-category></p><div data-notes></div></article><button type="button" data-reader-edit class="btn ghost" data-build-only>Edit record</button><button type="button" class="btn ghost" data-close-form>Close</button>',true);
 f.querySelector("[data-category]").textContent=(record.content&&record.content.category)||"";
 f.querySelector("[data-notes]").textContent=(record.content&&record.content.notes)||"No notes yet.";
 f.querySelector("[data-reader-edit]").onclick=function(){if(user&&user.id===uid&&activeTab()===tab&&true)editResidenceRecord(space,record,uid,tab);};
 mountResidenceAttachments(f,record.id,uid,tab,true);
 f._draftBaseline=formFingerprint(f);f._draftDirty=false;
}

/* Compact mode selector: shared presentation state, no authorization changes. */
function paintHabitatMode(b,enabled){b.innerHTML='<span class="mode-choice '+(!enabled?'active':'')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C8 4 4 10 6 17c7 2 14-2 14-13ZM4 21l10-10"/></svg>Live</span><span class="mode-choice '+(enabled?'active':'')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l10-10M12 3l3 1 5 5 1 3-3 3-9-9Z"/></svg>Build</span>';b.setAttribute("aria-label",enabled?"Build Mode active; switch to Live Mode":"Live Mode active; switch to Build Mode");}

/* Contextual Build toolbar: browse or reveal existing authorized editing tools. */
function ensureBuildTools(anchor){
 if(anchor.nextElementSibling&&anchor.nextElementSibling.matches("[data-build-toolbar]"))return;
 var bar=document.createElement("div");bar.dataset.buildToolbar="";bar.setAttribute("role","group");bar.setAttribute("aria-label","Build tools");
 [["browse","↖","Select"],["edit","✎","Edit"]].forEach(function(item){
 var b=document.createElement("button");b.type="button";b.dataset.buildTool=item[0];b.textContent=item[1]+" "+item[2];b.setAttribute("aria-pressed",String(item[0]===(document.body.classList.contains("habitat-edit-tool")?"edit":"browse")));b.onclick=function(){if(!user||!isAdmin||!true)return;if(editorHasChanges()){requestEditorExit(function(){setBuildTool(item[0]);});return;}setBuildTool(item[0]);};bar.appendChild(b);});anchor.after(bar);
}
function setBuildTool(tool){
 document.body.classList.toggle("habitat-edit-tool",tool==="edit"&&true);
 document.querySelectorAll("[data-build-tool]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.buildTool===tool));});
 if(tool!=="edit")document.querySelectorAll(".quiet-edit[open]").forEach(function(m){m.open=false;});
}

/* Personal Pulse inbox; all activity and preferences are owner-scoped. */
/* Pulse context is derived locally from existing ritual titles; never exported to push. */
function pulseClock12(v){var m=/^(\d{1,2}):(\d{2})/.exec(String(v||""));if(!m)return String(v||"");var h=Number(m[1]);return (h%12||12)+":"+m[2]+(h<12?" AM":" PM");}
function pulseContext(title){
 var t=String(title||"").toLowerCase();
 var rules=[
 [/shower|bath|brush teeth|skincare|skin care|hygiene/,"Personal care","A little maintenance for the main character."],
 [/water|hydrat/,"Hydration","Time for a water break."],
 [/breakfast|lunch|dinner|meal|snack|eat|nutrition/,"Nourishment","Your hunger bar isn't going to refill itself."],
 [/sleep|bedtime|rest|recover/,"Recovery","The main character needs downtime too."],
 [/doctor|dentist|appointment|checkup|check-up|medical/,"Healthcare","A little life admin for future you."],
 [/gym|workout|stretch|exercise|walk/,"Movement","Time to get the character moving."],
 [/laundry|clean|dishes|tidy|chores/,"Residence","The household has a side quest."],
 [/vocal|rehears|music|song|studio|creative/,"Creative development","The next era isn't rehearsing itself."],
 [/friend|family|social|call mom/,"Connection","A little time for your people."],
 [/bill|email|admin|work|task/,"Responsibilities","A side quest awaits."]
 ];
 for(var i=0;i<rules.length;i++)if(rules[i][0].test(t))return {category:rules[i][1],message:rules[i][2]};
 return {category:"Daily rhythm",message:"A new objective is available."};
}
async function openFreeWill(responseOnly,initialSection){
 responseOnly=responseOnly===true;
 if(!user)return;
 var uid=user.id, f=openForm("Pulse",'<section class="fw-panel pulse-room"><div class="pulse-room-hero"><div class="pulse-quarters-berth"><svg viewBox="0 0 160 120" aria-hidden="true"><g fill="none" stroke="#b9974f"><path d="M12 108V53Q80 -24 148 53V108Z"/><path d="M22 108V55Q80 -9 138 55V108"/><ellipse cx="80" cy="100" rx="54" ry="9"/><path d="M80 12V24M74 18H86"/></g></svg><div data-fw-avatar aria-hidden="true"></div></div><div><span class="pulse-quarters-kicker">Operating quarters</span><span class="pulse-room-date" data-fw-date></span><h3 data-fw-focus>Today with Pulse</h3><p data-fw-overview>Loading your reminders…</p></div></div><nav class="pulse-room-nav" aria-label="Pulse sections"><button type="button" data-fw-tab="today" aria-pressed="true">Today</button><button type="button" data-fw-tab="calendar" aria-pressed="false">Calendar</button><button type="button" data-fw-tab="rituals" aria-pressed="false">Rituals</button><button type="button" data-fw-tab="history" aria-pressed="false">History</button><button type="button" data-fw-tab="settings" aria-pressed="false">Settings</button></nav><div data-fw-status role="status">Loading…</div><section data-fw-extra="today" class="pulse-horizon" hidden></section><div data-fw-list></div><section data-fw-extra="calendar" hidden></section><section data-fw-extra="rituals" hidden><h3>New daily ritual</h3><label>Ritual <input data-fw-title maxlength="120" placeholder="Morning stretch"></label><label>Local time <input data-fw-time type="time" value="07:00"></label><button type="button" data-fw-create>Enable daily reminder</button></section><section data-fw-extra="settings" hidden><h3>Sound &amp; sensory experience</h3><div class="pulse-sensory-settings"><label class="pulse-source-toggle"><input type="checkbox" data-fw-audio> Enable companion sounds</label><label>Volume <input type="range" min="0" max="100" data-fw-volume></label><div class="pulse-preview-actions"><button type="button" data-fw-preview="arrival">Welcome</button><button type="button" data-fw-preview="attention">Attention</button><button type="button" data-fw-preview="success">Accomplishment</button></div><p data-fw-audio-status role="status" class="fw-note"></p></div><h3>Notification preferences</h3><label class="pulse-source-toggle"><input type="checkbox" data-fw-sources disabled> Department &amp; calendar alerts</label><p class="fw-note">Pulse checks scheduled events and dated records, respecting your delivery settings.</p><div data-fw-source-status role="status"></div><p class="fw-note">Choose how Pulse reaches you. Unresolved reminders remain available when device notifications are off.</p><fieldset data-fw-prefs disabled><label>Delivery <select data-fw-mode><option value="off">Off</option><option value="instant">Instant</option><option value="digest">Daily digest</option></select></label><label>Timezone <input data-fw-zone maxlength="100"></label><label>Quiet hours start <input data-fw-quiet-start type="time"></label><label>Quiet hours end <input data-fw-quiet-end type="time"></label><label>Digest time <input data-fw-digest type="time"></label><label><input type="checkbox" data-fw-mobile> Mobile</label><label><input type="checkbox" data-fw-desktop> Desktop</label><button type="button" data-fw-save>Save preferences</button></fieldset><div data-fw-pref-status role="status"></div><hr><h3>This device</h3><p class="fw-note">Notifications show only a generic Pulse update, not your private ritual details. On iPhone, open the installed Home Screen app first.</p><label>Device type <select data-fw-device><option value="mobile">Mobile</option><option value="desktop">Desktop</option></select></label><button type="button" data-fw-enable>Enable notifications on this device</button><button type="button" data-fw-disable>Disconnect this device</button><button type="button" data-fw-test>Send test notification</button><p data-fw-test-status role="status"></p><div data-fw-device-status role="status">Checking device…</div></section></section>',true);
 var status=f.querySelector('[data-fw-status]'),list=f.querySelector('[data-fw-list]'),prefs=f.querySelector('[data-fw-prefs]'),prefStatus=f.querySelector('[data-fw-pref-status]'),busy=0,refreshId=0,prefLoaded=false,savedPrefs=null;
 var roomSection=initialSection==="calendar"&&!responseOnly?"calendar":"today",roomNav=f.querySelector(".pulse-room-nav");
 function field(name){return f.querySelector('[data-fw-'+name+']');}
 function viewRoom(section){
  roomSection=section;
  roomNav.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.fwTab===section));});
  f.querySelectorAll("[data-fw-section],[data-fw-extra]").forEach(function(n){n.hidden=(n.dataset.fwSection||n.dataset.fwExtra)!==section;});
  list.hidden=section==="settings"||section==="calendar";if(section==="today"&&!responseOnly&&typeof hcRenderPulseDay==="function")hcRenderPulseDay(f.querySelector("[data-fw-extra=today]"),function(){viewRoom("calendar");});if(responseOnly){var h=f.querySelector("[data-fw-extra=today]");if(h)h.hidden=true;}if(section==="calendar"&&typeof renderHabitatCalendar==="function")renderHabitatCalendar(f.querySelector("[data-fw-extra=calendar]"));
 }
 roomNav.querySelectorAll("button").forEach(function(b){b.onclick=function(){viewRoom(b.dataset.fwTab);};});
 roomNav.hidden=responseOnly;
 var sensory=window.habitatPulseSensory;if(sensory){var audioPref=field("audio"),vol=field("volume"),audioStatus=field("audio-status");audioPref.checked=sensory.settings().enabled;vol.value=Math.round(sensory.settings().volume*100);audioPref.onchange=async function(){audioPref.checked=await sensory.enable(audioPref.checked);audioStatus.textContent=audioPref.checked?"Sound enabled on this device":"Sound off or unavailable";};vol.oninput=function(){sensory.volume(Number(vol.value)/100);};f.querySelectorAll("[data-fw-preview]").forEach(function(b){b.onclick=async function(){audioPref.checked=await sensory.preview(b.dataset.fwPreview);audioStatus.textContent=audioPref.checked?"Playing preview":"Audio unavailable";};});}
 var avatar=document.querySelector("#pulseCompanion .pulse-bug");
 if(avatar){var copy=avatar.cloneNode(true);copy.querySelectorAll("[id]").forEach(function(n){var old=n.id;n.id="room-"+old;copy.querySelectorAll("[fill]").forEach(function(el){if(el.getAttribute("fill")==="url(#"+old+")")el.setAttribute("fill","url(#"+n.id+")");});});field("avatar").appendChild(copy);}
 field("date").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
 function alive(){return user&&user.id===uid&&list.isConnected&&f.contains(list)&&!el("formOverlay").hidden;}
 function button(parent,label,fn){var b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=async function(){if(!alive()||busy)return;b.disabled=true;busy++;try{await fn();}catch(e){if(alive())status.textContent=e.message||"Action failed";}finally{busy--;b.disabled=false;}};parent.appendChild(b);return b;}
 async function rpc(name,args){var r=await db.rpc(name,args||{});if(r.error)throw r.error;return r.data;}
 function duration(s){s=Math.max(0,Math.floor(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+"h ":"")+m+"m "+(s%60)+"s";}
 function updateTimers(){if(document.hidden)return;list.querySelectorAll("[data-fw-started]").forEach(function(t){t.textContent=duration((Date.now()-Date.parse(t.dataset.fwStarted))/1000)+" elapsed";});}
 function loadPreferences(p){if(prefLoaded)return;prefLoaded=true;p=p||{};savedPrefs=p;field("mode").value=p.mode||"off";field("zone").value=p.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;field("quiet-start").value=(p.quiet_start||"").slice(0,5);field("quiet-end").value=(p.quiet_end||"").slice(0,5);field("digest").value=(p.digest_time||"08:00").slice(0,5);field("mobile").checked=!!p.mobile;field("desktop").checked=!!p.desktop;field("sources").checked=!!p.source_alerts;field("sources").disabled=false;prefs.disabled=false;}
 async function refresh(){
 var id=++refreshId,d=await rpc("free_will_list");if(!alive()||id!==refreshId)return;if(!d)throw Error("Access unavailable");
 list.replaceChildren();status.textContent="Private to you";loadPreferences(d.preferences);function uniqueRows(rows){var seen=new Set();return (rows||[]).filter(function(x){if(seen.has(x.id))return false;seen.add(x.id);return true;});}d.inbox=uniqueRows(d.inbox);d.active=uniqueRows(d.active);var due=d.inbox.length,active=d.active.length;field("focus").textContent=due?"Let’s tend to your day":active?"You’re making progress":"A little room to breathe";field("overview").textContent=due?due+" reminder"+(due===1?"":"s")+" waiting"+(active?" · "+active+" in progress":""):active?active+" in progress":"No rituals waiting right now";var section;function group(key){section=document.createElement("section");section.dataset.fwSection=key;list.appendChild(section);return section;}group("today");
 function heading(t){var h=document.createElement("h3");h.textContent=t;section.appendChild(h);}
 function item(t){var a=document.createElement("article");var h=document.createElement("strong");h.textContent=t;a.appendChild(h);section.appendChild(a);return a;}
 function note(a,t){var p=document.createElement("p");p.className="fw-note";p.textContent=t;a.appendChild(p);return p;}
 if(d.active.length)heading("In progress");
 (d.active||[]).forEach(function(x){var a=item(x.title),t=note(a,x.started_at?"":"Previous start · duration unknown");if(x.started_at)t.dataset.fwStarted=x.started_at;
 button(a,"Complete",async function(){if(!await rpc("free_will_finish",{p_id:x.id,p_abandon:false}))throw Error("Session already resolved");if(sensory)sensory.celebrate();await refresh();});
 button(a,"End without completing",async function(){if(!window.confirm("End this session without marking it complete?"))return;if(!await rpc("free_will_finish",{p_id:x.id,p_abandon:true}))throw Error("Session already resolved");await refresh();});});
 updateTimers();
 if(d.inbox.length)heading("Needs attention");else if(responseOnly){heading("Today");item("You’re all caught up.");}
 d.inbox.forEach(function(x){var a=item(x.title),context=pulseContext(x.title),actions=document.createElement("div");if(x.kind==="source_reminder"){a.classList.add("pulse-source-reminder");note(a,String(x.source_key||"").startsWith("responsibility:")?"Deadline protection":"Scheduled alert");var source=String(x.source_key||"").split(":")[0],routes={casting:"casting",opportunity:"casting",production:"callsheets",project:"callsheets",session:"callsheets",post:"callsheets",partnership:"partnerships",health:"residence-health-wellness",household:"residence-home-management",kitchen:"residence-bayou-blend"};actions.className="pulse-reminder-actions pulse-source-actions";a.append(actions);button(actions,"Open",async function(){if(source==="responsibility"&&typeof window.openHabitatResponsibilities==="function"){window.openHabitatResponsibilities();return;}if(source==="calendar"){if(responseOnly){openFreeWill(false,"calendar");return;}viewRoom("calendar");return;}var target=routes[source],t=target&&el("tabbtn-"+target);if(t&&!t.hidden){if(source==="health"&&typeof prepareHealthDestination==="function")prepareHealthDestination("Appointments");closeOv("formOverlay");t.click();}});button(actions,"Seen",async function(){if(!await rpc("free_will_respond",{p_id:x.id,p_response:"done"}))throw Error("Alert no longer available");await refresh();});button(actions,"Dismiss",async function(){if(!await rpc("free_will_respond",{p_id:x.id,p_response:"skipped"}))throw Error("Alert no longer available");await refresh();});return;}actions.className="pulse-reminder-actions";note(a,context.category+" · "+context.message);a.appendChild(actions);[["Doing it now","started"],["Already done","done"],["Remind 30m","snoozed"],["Skip today","skipped"]].forEach(function(v){button(actions,v[0],async function(){if(!await rpc("free_will_respond",{p_id:x.id,p_response:v[1]}))throw Error("Reminder no longer available");if(v[1]==="done"&&sensory)sensory.celebrate();await refresh();});});});
 if(responseOnly){button(section,"Manage Pulse",async function(){openFreeWill(false);});viewRoom("today");return;}
 var zone=(d.preferences&&d.preferences.timezone)||Intl.DateTimeFormat().resolvedOptions().timeZone,nowTime;
 try{nowTime=new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());}catch(_){nowTime=new Date().toTimeString().slice(0,5);}
 var currentTitles=new Set(d.inbox.concat(d.active).map(function(x){return String(x.title||"").trim().toLowerCase();})),upcoming=(d.workflows||[]).filter(function(x){return x.enabled&&x.daily_time&&!currentTitles.has(String(x.title||"").trim().toLowerCase());}).map(function(x){var time=x.daily_time.slice(0,5);return {title:x.title,time:time,tomorrow:time<=nowTime};}).sort(function(a,b){return Number(a.tomorrow)-Number(b.tomorrow)||a.time.localeCompare(b.time);});
 if(upcoming.length){heading("Next rituals");upcoming.slice(0,3).forEach(function(x){var a=item(x.title);a.classList.add("pulse-next-ritual");note(a,(x.tomorrow?"Tomorrow":"Today")+" · "+pulseClock12(x.time));});button(section,"View rituals ›",async function(){viewRoom("rituals");}).className="pulse-text-action";}
 var completedToday=(d.history||[]).filter(function(x){var dt=x.completed_at||x.responded_at;return !x.abandoned_at&&(x.completed_at||x.response==="done")&&x.kind!=="source_reminder"&&dt&&new Date(dt).toDateString()===new Date().toDateString();});if(completedToday.length){heading("Today’s accomplishments");completedToday.forEach(function(x){var a=item(x.title);a.classList.add("pulse-accomplishment");note(a,"Completed · "+new Date(x.completed_at||x.responded_at).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",hour12:true}));});}
 group("rituals");heading("Daily rituals");if(!d.workflows.length)item("No rituals configured");
 d.workflows.forEach(function(x){var a=item(x.title+" · "+(x.enabled?"Enabled":"Paused")+" · "+pulseClock12(x.daily_time));note(a,pulseContext(x.title).category);if(x.enabled)button(a,"Pause",async function(){if(!await rpc("free_will_pause",{p_id:x.id}))throw Error("Ritual unavailable");await refresh();});else button(a,"Resume",async function(){if(!await rpc("free_will_edit",{p_id:x.id,p_title:x.title,p_time:x.daily_time,p_enabled:true}))throw Error("Ritual unavailable");await refresh();});button(a,"Delete",async function(){if(!window.confirm("Delete this ritual? Its reminder history will also be removed."))return;if(!await rpc("free_will_delete",{p_id:x.id}))throw Error("Ritual unavailable");await refresh();});button(a,"Edit",async function(){if(a.querySelector("[data-fw-edit-ritual]"))return;var editor=document.createElement("div");editor.dataset.fwEditRitual="";var nameLabel=document.createElement("label"),name=document.createElement("input");nameLabel.textContent="Ritual name";name.value=x.title;name.maxLength=120;nameLabel.appendChild(name);var timeLabel=document.createElement("label"),time=document.createElement("input");timeLabel.textContent="Local time";time.type="time";time.value=(x.daily_time||"07:00").slice(0,5);timeLabel.appendChild(time);editor.append(nameLabel,timeLabel);a.appendChild(editor);button(editor,"Save ritual",async function(){if(!name.value.trim()||!time.value)throw Error("Enter a name and valid time");if(!await rpc("free_will_edit",{p_id:x.id,p_title:name.value.trim(),p_time:time.value,p_enabled:x.enabled}))throw Error("Ritual unavailable");await refresh();});button(editor,"Cancel",async function(){editor.remove();});});});
 var history=group("history");heading("History");if(!(d.history||[]).length)item("No past activity yet");
 (d.history||[]).forEach(function(x){var a=item(x.title);var s=x.abandoned_at?"Ended without completion":x.completed_at||x.response==="done"?"Completed":x.response==="snoozed"?"Snoozed":"Skipped";var dt=x.completed_at||x.abandoned_at||x.responded_at;note(a,s+(x.elapsed_seconds!=null?" · "+duration(x.elapsed_seconds):s==="Completed"?" · Duration not recorded":"")+(dt?" · "+new Date(dt).toLocaleString():""));});
 viewRoom(roomSection);
 }
 field("sources").onchange=async function(){var b=this,wanted=b.checked;if(!alive()||busy){b.checked=!wanted;return;}b.disabled=true;busy++;try{await rpc("free_will_sources_set",{p_enabled:wanted});if(alive()){field("source-status").textContent=wanted?"Department alerts enabled.":"Department alerts off.";await refresh();}}catch(e){if(alive()){b.checked=!wanted;field("source-status").textContent="Could not save preference.";}}finally{busy--;b.disabled=false;}};
 field("create").onclick=async function(){var b=this,t=field("title"),v=field("time");if(!alive()||busy||!t.value.trim()||!v.value)return;b.disabled=true;busy++;try{await rpc("free_will_create",{p_title:t.value.trim(),p_time:v.value,p_timezone:Intl.DateTimeFormat().resolvedOptions().timeZone});if(alive()){t.value="";await refresh();}}catch(e){if(alive())status.textContent=e.message||"Could not enable reminder";}finally{busy--;b.disabled=false;}};
 field("save").onclick=async function(){if(!alive()||busy)return;var s=field("quiet-start").value,e=field("quiet-end").value;if((!!s!==!!e)||(s&&s===e)){prefStatus.textContent="Choose two different quiet-hour times, or clear both.";return;}var digest=field("digest").value;if(field("mode").value==="digest"&&s&&e&&(s<e?digest>=s&&digest<e:digest>=s||digest<e)){prefStatus.textContent="Digest time falls within quiet hours. Choose a different time or Instant delivery.";return;}busy++;prefs.disabled=true;try{await rpc("free_will_preferences",{p_mode:field("mode").value,p_timezone:field("zone").value.trim(),p_quiet_start:s||null,p_quiet_end:e||null,p_digest_time:field("digest").value,p_mobile:field("mobile").checked,p_desktop:field("desktop").checked});if(alive()){savedPrefs={mode:field("mode").value,mobile:field("mobile").checked,desktop:field("desktop").checked};prefStatus.textContent="Preferences saved. Connect each device separately to receive notifications.";await deviceStatus();}}catch(err){if(alive())prefStatus.textContent=err.message||"Could not save preferences";}finally{busy--;prefs.disabled=false;}};

 function support(){return window.isSecureContext&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;}
 function devMessage(t){if(alive())field("device-status").textContent=t;}
 function keyBytes(s){var raw=atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4));return Uint8Array.from(raw,function(c){return c.charCodeAt(0);});}
 async function deviceStatus(){
  if(!alive())return;
  if(!support()){field("enable").disabled=true;field("disable").disabled=true;devMessage("Device notifications are unavailable here. On iPhone, add The Habitat to your Home Screen and open it there.");return;}
  try{var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription(),linked=sub&&await rpc("free_will_push_status",{p_endpoint:sub.endpoint});if(!alive())return;field("disable").disabled=!linked;field("enable").disabled=Notification.permission==="denied";devMessage(linked?"This device is connected. "+(savedPrefs&&savedPrefs.mode==="digest"?"Daily digest is selected; choose Instant for individual reminders.":savedPrefs&&savedPrefs.mode==="off"?"Push delivery is off.":"Instant delivery follows your quiet hours."):Notification.permission==="denied"?"Notifications are blocked in your device settings.":"This device is not connected to your account.");}catch(_){devMessage("Could not check device status.");}
 }
 field("device").value=/iPhone|iPad|Android/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)?"mobile":"desktop";
 field("enable").onclick=async function(){
  if(!alive()||busy||!support())return;
  var kind=field("device").value;
  if(!savedPrefs||savedPrefs.mode==="off"||!savedPrefs[kind]){devMessage("Save Instant or Daily digest and enable this device type first.");return;}
  busy++;var b=this;b.disabled=true;var created=null;
  try{
   // Request only in direct response to the user's click, before any asynchronous work.
   var permission=Notification.permission==="granted"?"granted":await Notification.requestPermission();
   if(permission!=="granted"){devMessage("Permission was not granted. Your private inbox still works.");return;}
   var reg=await Promise.race([navigator.serviceWorker.ready,new Promise(function(_,reject){setTimeout(function(){reject(Error("Could not activate the app worker"));},10000);})]);
   if(!alive())return;
   var session=await db.auth.getSession();if(session.error||!session.data.session||session.data.session.user.id!==uid)throw Error("Sign in again first");
   var config=await db.functions.invoke("habitat-free-will-push",{body:{action:"config"}});
   if(config.error||!config.data||!config.data.publicKey)throw Error("Push configuration unavailable");
   if(!alive())return;
   var sub=await reg.pushManager.getSubscription();
   if(!sub){sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(config.data.publicKey)});created=sub;}
   if(!alive())throw Error("Session changed; reconnect after signing in");
   var json=sub.toJSON();
   await rpc("free_will_push_register",{p_endpoint:sub.endpoint,p_p256dh:json.keys.p256dh,p_auth:json.keys.auth,p_kind:kind,p_expiry:sub.expirationTime?new Date(sub.expirationTime).toISOString():null});
   created=null;await deviceStatus();
  }catch(e){if(created)try{await created.unsubscribe();}catch(_){}devMessage(e.message||"Could not connect this device");}
  finally{busy--;b.disabled=false;}
 };
 field("test").onclick=async function(){if(!alive()||busy||!support())return;var b=this,t=field("test-status");busy++;b.disabled=true;t.textContent="Sending test…";try{var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription();if(!sub||!await rpc("free_will_push_status",{p_endpoint:sub.endpoint}))throw Error("Connect this device first.");var result=await db.functions.invoke("habitat-free-will-push",{body:{action:"test",endpoint:sub.endpoint}});if(result.error)throw Error("Test unavailable. Wait one minute and check device connection.");t.textContent=result.data.accepted?"Push service accepted the test. Check your phone notifications.":"Push failed: "+(result.data.httpStatus?"HTTP "+result.data.httpStatus:"transport error");}catch(e){t.textContent=e.message||"Test failed";}finally{busy--;b.disabled=false;}};
 field("disable").onclick=async function(){
  if(!alive()||busy||!support())return;
  busy++;var b=this;b.disabled=true;
  try{var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription();if(sub&&await rpc("free_will_push_revoke",{p_endpoint:sub.endpoint})){try{await sub.unsubscribe();}catch(_){}devMessage("Device disconnected.");}await deviceStatus();}
  catch(e){devMessage(e.message||"Could not disconnect device");}finally{busy--;}
 };
 try{await refresh();await deviceStatus();}catch(e){if(alive())status.textContent=e.message||"Could not load Pulse";}
 if(responseOnly)viewRoom("today");
 var onVisible=function(){if(!alive()){document.removeEventListener("visibilitychange",onVisible);return;}if(!document.hidden&&!busy&&!list.querySelector("[data-fw-edit-ritual]"))refresh().catch(function(){});};document.addEventListener("visibilitychange",onVisible);
 var poll=setInterval(async function(){if(!alive()){clearInterval(poll);clearInterval(tick);document.removeEventListener("visibilitychange",onVisible);return;}if(document.hidden||busy||list.querySelector("[data-fw-edit-ritual]"))return;try{await refresh();}catch(e){if(alive())status.textContent="Refresh unavailable; retrying automatically.";}},60000);
 var tick=setInterval(function(){if(!alive()){clearInterval(tick);clearInterval(poll);return;}updateTimers();},1000);
}
el("habitatFreeWill").addEventListener("click",function(){if(editorHasChanges()){requestEditorExit(function(){openFreeWill(false);});return;}openFreeWill(false);});

/* Register the PWA shell without requesting notification consent or subscribing. */
if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("./sw.js").catch(function(){/* Inbox still works without PWA support. */});

/* Disconnect an explicitly signed-out device, never another owner's subscription. */
async function disconnectFreeWillOnSignOut(){
 if(!("serviceWorker" in navigator)||!db||!user)return;
 try{var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&reg.pushManager&&await reg.pushManager.getSubscription();if(!sub)return;
 var result=await db.rpc("free_will_push_revoke",{p_endpoint:sub.endpoint});if(!result.error&&result.data)await sub.unsubscribe();
 }catch(_){}
}
