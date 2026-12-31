const chapters=['cover','artist','records','stages','cinema','press'];let current='cover';
function show(name){if(!chapters.includes(name))name='cover';current=name;document.body.dataset.chapter=name;document.querySelectorAll('.page').forEach(p=>{p.hidden=p.id!==name;if(!p.hidden)p.scrollTop=0});document.querySelectorAll('.chapter-nav button').forEach(b=>{b.classList.toggle('active',b.dataset.show===name);b.setAttribute('aria-current',b.dataset.show===name?'page':'false')});if(location.hash!=='#'+name)history.replaceState(null,'','#'+name);if(name==='stages')requestAnimationFrame(renderPins);document.querySelector('.dossier-return').hidden=name==='cover';if(name==='cover'&&window.updateDossierSelection)window.updateDossierSelection(selectedRecord)}
document.querySelectorAll('[data-show]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();show(b.dataset.show)}));window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
const records=[{"name":"SHUT UP","short":"SHUT UP","type":"Single","plays":14572,"image":"assets/shutup.jpg","url":"https://open.spotify.com/track/5E5ydnO8GZ3FWaS1qCZGpF","year":2023,"duration":"2:14"},{"name":"KILLA BITCH - ORIGINAL MIX","short":"KILLA BITCH","type":"Electronic · with DAVID BLK","plays":31860,"image":"assets/killa.jpg","url":"https://open.spotify.com/track/0gA3Wikk2H0APbOMjmQlqe","year":2023,"duration":"4:04"},{"name":"ILLUSIONS","short":"ILLUSIONS","type":"Single","plays":7358,"image":"assets/illusions-cover.jpg","url":"https://open.spotify.com/track/0hqUECsISZjHxXLrVCqC2r","year":2023,"duration":"2:25","date":"Dec 25, 2023"},{"name":"TAG","short":"TAG","type":"Single","plays":7411,"image":"assets/tag.jpg","url":"https://open.spotify.com/track/2vgjYPF5gCbeFmrTgq2TX0","year":2024,"duration":"2:12"},{"name":"POPPIN'","short":"POPPIN'","type":"Single","plays":10225,"image":"assets/poppin.png","url":"https://open.spotify.com/track/6hpKFiI9m6sE5471YOM452","year":2024,"duration":"2:57"},{"name":"WACKADOODLE (FREESTYLE)","short":"WACKADOODLE","type":"Freestyle","plays":4642,"image":"https://i.scdn.co/image/ab67616d0000b2737fd7a1e350ebe01f9d419f1b","url":"https://open.spotify.com/track/2bpx1eCOoAyDQrePxjbEag","year":2024,"duration":"2:00"},{"name":"KILLING SPREE","short":"KILLING SPREE","type":"Single","plays":9612,"image":"assets/killing.jpg","url":"https://open.spotify.com/track/2peEyFYRMyvUsxCasHkXRJ","year":2025,"duration":"2:26"},{"name":"DO IT!","short":"DO IT!","type":"Single","plays":7429,"image":"https://i.scdn.co/image/ab67616d0000b273a3f356b76bac3ec5b8be13e7","url":"https://open.spotify.com/track/56ly5ESfY2aAiOrTOSxRiK","year":2025,"duration":"2:17","date":"Nov 1, 2025"},{"name":"TO THE TOP","short":"TO THE TOP","type":"Feature · Baby Rouge & JAYCIE J","plays":3984,"image":"assets/tothetop.jpg","url":"https://open.spotify.com/track/7KzsHFtmjcIwoLEee0hquQ","year":2026,"duration":"2:47","date":"Apr 3, 2026"}];
const format=n=>n.toLocaleString('en-US');
const known=records.filter(r=>r.plays!==null),total=known.reduce((n,r)=>n+r.plays,0),maxPlays=Math.max(...known.map(r=>r.plays)),ranked=[...known].sort((a,b)=>b.plays-a.plays);
const shelf=document.querySelector('#recordShelf'),chart=document.querySelector('#recordChart');
records.forEach((r,i)=>{const b=document.createElement('button'),im=document.createElement('img'),label=document.createElement('span'),year=document.createElement('small');im.src=r.image;im.alt='';label.textContent=r.short;year.textContent=r.year;label.append(year);b.append(im,label);b.onclick=()=>chooseRecord(i);shelf.append(b);const row=document.createElement('button');row.className='stream-row';row.innerHTML='<span class="stream-title"></span><span class="stream-track"><i></i></span><span class="stream-value"></span>';row.querySelector('.stream-title').textContent=r.short;row.querySelector('.stream-value').textContent=r.plays===null?'N/A':format(r.plays);row.querySelector('i').style.width=(r.plays===null?0:r.plays/maxPlays*100)+'%';row.onclick=()=>chooseRecord(i);chart.append(row)});
let selectedRecord=0;function chooseRecord(i){selectedRecord=i;const r=records[i],cover=document.querySelector('#recordCover');cover.src=r.image;cover.alt=r.name+' artwork';document.querySelector('#recordName').textContent=r.name;document.querySelector('#recordType').textContent=[r.type,r.date||r.year,r.duration].filter(Boolean).join(' · ');document.querySelector('#recordPlays').textContent=r.plays===null?'Not available':format(r.plays);document.querySelector('#recordShare').textContent=r.plays===null?'—':(r.plays/total*100).toFixed(1)+'%';document.querySelector('#recordRank').textContent=r.plays===null?'—':'#'+(ranked.indexOf(r)+1)+' of '+known.length;document.querySelector('#recordListen').href=r.url;[...shelf.children,...chart.children].forEach((b,j)=>{const sel=j%records.length===i;b.classList.toggle('selected',sel);b.setAttribute('aria-pressed',String(sel))})}
document.querySelector('#catalogTotal').textContent=format(total);document.querySelector('#impactStreams').textContent=format(total);chooseRecord(0);
document.querySelectorAll('[data-record-view]').forEach(b=>b.onclick=()=>{document.querySelector('#records').dataset.panel=b.dataset.recordView;document.querySelectorAll('[data-record-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});

const map=document.querySelector('#atlasMap'),mapImage=document.querySelector('#atlasImage'),pins=document.querySelector('#mapPins'),index=document.querySelector('#venueIndex'),tiles=document.querySelector('#atlasTiles'),venueInfo=document.querySelector('#venueInfo');
let selected=10,region='us',tileKey='';
const merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const points=venues.map(v=>({x:((v.lng+98.35)/360*4096+500)/1000,y:((merc(38.5)-merc(v.lat))/(2*Math.PI)*4096+290)/580}));
const florida=venues.map((v,i)=>i).filter(i=>i<=10||i>=14);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const world=(lat,lng,z)=>({x:(lng+180)/360*256*2**z,y:(.5-merc(lat)/(2*Math.PI))*256*2**z});
let view={scale:1,scaleY:1,x:0,y:0};
function regionalView(w,h){
  const xs=florida.map(i=>points[i].x),ys=florida.map(i=>points[i].y);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  // Fit every Florida location with padding on all sides, in the same Mercator projection.
  const aspectFactor=w*.58/h;
  const scale=Math.min(.64/(Math.max(...xs)-Math.min(...xs)),.70/((Math.max(...ys)-Math.min(...ys))*aspectFactor));
  const scaleY=scale*aspectFactor;return {scale,scaleY,x:.5-cx*scale,y:.5-cy*scaleY};
}
function updateMapImage(){
  mapImage.style.height=region==='florida'?(map.clientWidth*.58)+'px':'100%';
  mapImage.style.transform='translate('+view.x*100+'%,'+(region==='florida'?view.y*map.clientHeight/(map.clientWidth*.58):view.y)*100+'%) scale('+view.scale+')';
  if(region!=='florida'){tiles.replaceChildren();tileKey='';tiles.classList.remove('ready');return}
  const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;
  // Real street-map tiles at the closest useful zoom; original map stays visible if a tile fails.
  const z=clamp(Math.ceil(Math.log2(w*view.scale/1000))+4,5,13);
  const worldScale=2**(z-4),px=w*view.scale/(1000*worldScale),py=h*view.scaleY/(580*worldScale);
  const base=world(38.5,-98.35,z);
  const originX=(500-base.x/worldScale)*view.scale*w/1000+view.x*w;
  const originY=(290-base.y/worldScale)*view.scaleY*h/580+view.y*h;
  const tx0=Math.floor(-originX/(256*px)),tx1=Math.floor((w-originX)/(256*px)),ty0=Math.floor(-originY/(256*py)),ty1=Math.floor((h-originY)/(256*py));
  const key=[w,h,z,tx0,tx1,ty0,ty1].join(':');if(key===tileKey)return;tileKey=key;
  tiles.replaceChildren();tiles.classList.remove('ready');let pending=0,failed=false;const batch=document.createDocumentFragment(),images=[];
  for(let x=tx0;x<=tx1;x++)for(let y=ty0;y<=ty1;y++){
    if(y<0||y>=2**z)continue;let im=document.createElement('img');im.alt='';im.style.cssText='position:absolute;left:'+((x*256*px)+originX)+'px;top:'+((y*256*py)+originY)+'px;width:'+Math.ceil(256*px+1)+'px;height:'+Math.ceil(256*py+1)+'px';im.dataset.src='https://tile.openstreetmap.org/'+z+'/'+((x+2**z)%2**z)+'/'+y+'.png';images.push(im);batch.append(im)
  }
  pending=images.length;tiles.append(batch);
  images.forEach(im=>{im.onload=()=>{if(key!==tileKey)return;if(--pending===0&&!failed)tiles.classList.add('ready')};im.onerror=()=>{if(key!==tileKey)return;failed=true;--pending};im.src=im.dataset.src});
}
function setRegion(next){region=next;map.dataset.region=next;document.querySelector('#overview').setAttribute('aria-pressed',String(next==='us'));document.querySelector('#flZoom').setAttribute('aria-pressed',String(next==='florida'));document.querySelector('#atlasHint').textContent=next==='us'?'Tap a photograph to explore a performance.':'South Florida · tap any of the 15 venue photographs.';renderPins()}
function renderPins(){
  const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;
  view=region==='florida'?regionalView(w,h):{scale:1,scaleY:1,x:0,y:0};updateMapImage();pins.replaceChildren();
  const groups=region==='florida'?florida.map(i=>({i,ids:[i]})):[{i:13,ids:[13]},{i:12,ids:[12]},{i:11,ids:[11]},{i:10,ids:florida}];
  const bw=region==='florida'?(w<500?43:62):(w<500?54:76),bh=bw+10;
  // A fixed collision-free lattice guarantees every thumbnail is visible and tappable.
  const cols=Math.max(1,Math.floor(w/(bw+5))),rows=Math.max(1,Math.floor((h-15)/(bh+5)));
  const slots=[];for(let cy=0;cy<rows;cy++)for(let cx=0;cx<cols;cx++)slots.push({x:(cx+.5)*w/cols,y:(cy+.5)*(h-15)/rows});
  groups.forEach(g=>{
    const p=points[g.i],ax=(p.x*view.scale+view.x)*w,ay=(p.y*view.scaleY+view.y)*h;
    slots.sort((a,b)=>((a.x-ax)**2+(a.y-ay+bh/2)**2)-((b.x-ax)**2+(b.y-ay+bh/2)**2));
    const pos=slots.shift()||{x:clamp(ax,bw/2+3,w-bw/2-3),y:clamp(ay-bh/2,bh/2+3,h-bh/2-3)};
    const dx=ax-pos.x,dy=ay-pos.y,leader=document.createElement('span');leader.className='photo-pin-leader';leader.style.cssText='left:'+pos.x+'px;top:'+pos.y+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';pins.append(leader);
    const dot=document.createElement('span');dot.className='photo-pin-anchor';dot.style.left=ax+'px';dot.style.top=ay+'px';pins.append(dot);
    const b=document.createElement('button'),im=document.createElement('img'),v=venues[g.i];b.className='photo-pin'+(g.i===selected?' selected':'');b.style.cssText='left:'+pos.x+'px;top:'+pos.y+'px;width:'+bw+'px;height:'+bh+'px';im.src=v.photo;im.alt='';b.append(im);
    if(g.ids.length>1){const tag=document.createElement('span');tag.className='photo-pin-count';tag.textContent=g.ids.length;b.append(tag);b.setAttribute('aria-label','South Florida — '+g.ids.length+' venue photographs');b.title='Explore South Florida venues';b.onclick=()=>setRegion('florida')}
    else{b.setAttribute('aria-label',v.name+' — '+v.city);b.title=v.name;b.onclick=()=>selectVenue(g.i)}
    pins.append(b);
  })
}
function selectVenue(i){selected=(i+venues.length)%venues.length;const v=venues[selected],im=document.querySelector('#venuePhoto');im.src=v.photo;im.alt=v.photoAlt;document.querySelector('#venueRegion').textContent=v.city;document.querySelector('#venueTitle').textContent=v.name;document.querySelector('#venueEvent').textContent=[v.event,v.approximate?'Historical address: '+v.address+' (approximate pin)':''].filter(Boolean).join(' · ');document.querySelector('#venueCount').textContent=(selected+1)+' / '+venues.length;document.querySelectorAll('#venueDirectory button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));[...index.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));if(!venueInfo.open)venueInfo.showModal();renderPins()}
venues.forEach((v,i)=>{let b=document.createElement('button');b.textContent=v.name;b.onclick=()=>selectVenue(i);index.append(b);let d=document.createElement('button'),im=document.createElement('img'),label=document.createElement('span');im.src=v.photo;im.alt='';label.textContent=v.name;d.append(im,label);d.onclick=()=>{document.querySelector('#directoryDialog').close();selectVenue(i)};document.querySelector('#venueDirectory').append(d)});
document.querySelector('#overview').onclick=()=>setRegion('us');document.querySelector('#flZoom').onclick=()=>setRegion('florida');document.querySelectorAll('[data-atlas-region]').forEach(b=>b.onclick=()=>b.dataset.atlasRegion==='florida'?setRegion('florida'):selectVenue(Number(b.dataset.atlasRegion)));document.querySelector('#allPhotos').onclick=()=>document.querySelector('#directoryDialog').showModal();document.querySelector('#venuePrev').onclick=()=>selectVenue(selected-1);document.querySelector('#venueNext').onclick=()=>selectVenue(selected+1);new ResizeObserver(renderPins).observe(map);setRegion('us');
const films=[{title:'PERFORMANCE REEL',type:'LIVE PERFORMANCE',desc:'Selected live moments from the JAYCIE J stage archive.',image:'reel.jpg',url:'https://youtube.com/shorts/a-PE-GKEnu8'},{title:'DO IT! LIVE',type:'LITFEST JACKSONVILLE',desc:'A festival performance from Jacksonville, Florida.',image:'lit.jpg',url:'https://youtu.be/SWoy96pXkfw'},{title:'ILLUSIONS',type:'OFFICIAL MUSIC VIDEO',desc:'Music and visual storytelling.',image:'illusions.jpg',url:'https://www.youtube.com/watch?v=wotiMMckDBc'},{title:'I LIKE MONEY',type:'BB & FRIENDS · ATLANTA',desc:'Live performance at BB & Friends in Atlanta.',image:'atlanta-performance.jpg',url:'https://www.youtube.com/watch?v=Ohjk0VPSiXU'},{title:'NOLA SPOTLIGHT',type:'PIXEL CINEMA · INTERVIEW',desc:'Full five-question interview with JAYCIE J.',image:'pixel-interview.jpg',url:'https://www.youtube.com/watch?v=0gVHbW2kBnM'}];function selectFilm(i){let f=films[i];document.querySelector('#filmImage').src='assets/'+f.image;document.querySelector('#filmImage').alt=f.title;document.querySelector('#filmTitle').textContent=f.title;document.querySelector('#filmType').textContent=f.type;document.querySelector('#filmDesc').textContent=f.desc;document.querySelector('#filmLink').href=f.url;document.querySelector('#filmWatch').href=f.url;document.querySelector('#filmWatch').textContent=f.search?'FIND ON YOUTUBE':'WATCH ON YOUTUBE';document.querySelectorAll('[data-film]').forEach((b,j)=>{b.classList.toggle('selected',j===i);b.setAttribute('aria-pressed',j===i)})}document.querySelectorAll('[data-film]').forEach(b=>b.onclick=()=>selectFilm(Number(b.dataset.film)));selectFilm(0);show(location.hash.slice(1)||'cover');

document.querySelectorAll('[data-artist-view]').forEach(b=>b.onclick=()=>{document.querySelector('#artist').dataset.panel=b.dataset.artistView;document.querySelectorAll('[data-artist-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
document.querySelectorAll('[data-press-view]').forEach(b=>b.onclick=()=>{document.querySelector('#press').dataset.panel=b.dataset.pressView;document.querySelectorAll('[data-press-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
document.querySelector('#directoryOpen').onclick=()=>document.querySelector('#directoryDialog').showModal();

document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.close).close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));

const eras=[
{src:'live-cover.jpg',label:'The Joint · Copper curls',source:'Original EPK'},
{src:'studio.jpg',label:'Black sequins · Studio editorial',source:'Original EPK'},
{src:'epk-streetwear.jpg',label:'Houndstooth · Streetwear',source:'Original EPK'},
{src:'epk-playful.jpg',label:'Playful studio portrait',source:'Original EPK'},
{src:'epk-satin.jpg',label:'Champagne satin · Editorial',source:'Original EPK'},
{src:'epk-green-stage.jpg',label:'Black bob · The Joint',source:'Original EPK'},
{src:'epk-voyage-performance.jpg',label:'Platinum blonde · Live performance',source:'Original EPK / VoyageMIA',crop:true},
{src:'pink.jpg',label:'Pink furry hat · Live show',source:'Performance archive'},
{src:'lace.jpg',label:'Black lace · Editorial portrait',source:'Photo archive'},
{src:'venue-13.jpg',label:'BB & Friends · Atlanta',source:'Performance archive'},
{src:'venue-12.jpg',label:'Streetwear portrait',source:'Performance archive'},
{src:'era-shut-up.jpg',label:'SHUT UP · Lime-green portrait',source:'Artist-supplied'},
{src:'era-afro-portrait.jpg',label:'Double afro · Studio portrait',source:'Artist-supplied'},
{src:'era-afro-outdoor.jpg',label:'Double afro · Outdoor editorial',source:'Artist-supplied'},
{src:'era-thriller.jpg',label:'Thriller-inspired editorial',source:'Artist-supplied'},
{src:'era-skyline.jpg',label:'Skyline · Night editorial',source:'Artist-supplied'},
{src:'era-gold-rose.jpg',label:'Gold velvet & rose · Cinematic editorial',source:'Artist-supplied'},
{src:'era-tag.jpg',label:'TAG · Color editorial',source:'Artist-supplied'},
{src:'era-cosmic.jpg',label:'Cosmic visual concept',source:'Artist-supplied'},
{src:'era-spotlight.jpg',label:'Spotlight · Noir portrait',source:'Artist-supplied'},
{src:'era-special-edition.webp',label:'JAYCIE Special Edition · Editorial concept',source:'Artist-supplied'},
{src:'era-crystal-tear.webp',label:'Crystal tear · Beauty editorial',source:'Artist-supplied'},
{src:'era-blonde-lace.webp',label:'Blonde lace · Editorial',source:'Artist-supplied'},
{src:'era-monochrome.webp',label:'Monochrome portrait',source:'Artist-supplied'},
{src:'era-water-portrait.webp',label:'Water portrait · Creative visual',source:'Artist-supplied'},
{src:'era-rain.webp',label:'Rain · Cinematic portrait',source:'Artist-supplied'},
{src:'era-submerged.webp',label:'Submerged · Creative visual',source:'Artist-supplied / AI-assisted'},
{src:'era-bayou.jpg',label:'Bayou · Louisiana landscape portrait',source:'Artist-supplied'},
{src:'era-intensity.webp',label:'Intensity · Experimental portrait',source:'Artist-supplied'},
{src:'era-black-gown.jpg',label:'Black sequins · Full-length editorial',source:'Artist-supplied'},
{src:'era-pink-live-monochrome.jpg',label:'Pink furry hat · Monochrome live performance',source:'Performance archive'},
{src:'era-fire.jpg',label:'Fire · Cinematic visual concept',source:'Artist-supplied'},
{src:'era-pink-crowd.jpg',label:'Pink furry hat · Crowd interaction',source:'Performance archive'},
{src:'era-history-spotify.jpg',label:'5,004 monthly listeners · Historical snapshot',source:'Spotify'}];
const eraDialog=document.querySelector('#eraDialog'),eraGallery=document.querySelector('#eraGallery');
let activeEra=0;
function chooseEra(i){activeEra=(i+eras.length)%eras.length;const e=eras[activeEra],img=document.querySelector('#eraFull'),crop=document.querySelector('#eraCrop');img.hidden=!!e.crop;crop.hidden=!e.crop;if(e.crop){crop.style.backgroundImage='url("assets/'+e.src+'")';crop.setAttribute('aria-label','JAYCIE J — '+e.label)}else{img.src='assets/'+e.src;img.alt='JAYCIE J — '+e.label}document.querySelector('#eraCaption').textContent=e.label;document.querySelector('#eraSource').textContent=e.source;[...eraGallery.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(activeEra===j)));const view=document.querySelector('.era-view');view.classList.remove('era-reveal');requestAnimationFrame(()=>view.classList.add('era-reveal'))}
eras.forEach((e,i)=>{const b=document.createElement('button');const im=document.createElement(e.crop?'span':'img');if(e.crop){im.className='era-crop-thumb';im.style.backgroundImage='url("assets/'+e.src+'")'}else{im.src='assets/'+e.src;im.alt=''}b.setAttribute('aria-label',e.label);b.title=e.label;b.append(im);b.onclick=()=>chooseEra(i);eraGallery.append(b)});
function openEra(){chooseEra(activeEra);if(!eraDialog.open)eraDialog.showModal()}
document.querySelector('#eraOpen').onclick=openEra;document.querySelector('#historicSpotifyProof').onclick=()=>{chooseEra(eras.length-1);openEra()};
document.querySelector('#eraPrev').onclick=()=>chooseEra(activeEra-1);
document.querySelector('#eraNext').onclick=()=>chooseEra(activeEra+1);
eraDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();chooseEra(activeEra+(e.key==='ArrowLeft'?-1:1))}});
let eraTouch=null;document.querySelector('.era-view').addEventListener('touchstart',e=>{eraTouch=e.changedTouches[0].clientX},{passive:true});document.querySelector('.era-view').addEventListener('touchend',e=>{if(eraTouch===null)return;const delta=e.changedTouches[0].clientX-eraTouch;if(Math.abs(delta)>50)chooseEra(activeEra+(delta<0?1:-1));eraTouch=null},{passive:true});
if(new URLSearchParams(location.search).get('archive')==='1'){show('artist');openEra()}
eraDialog.addEventListener('close',()=>{const url=new URL(location.href);if(url.searchParams.has('archive')){url.searchParams.delete('archive');history.replaceState(null,'',url.pathname+url.search+url.hash)}});
// A single spatial dossier: each artifact opens its existing detail view.
const dossierTimeline=document.querySelector('#dossierTimeline'), dossierBars=document.querySelector('#dossierBars');let dossierSelected=records.length-1;
function chooseDossierRecord(i){const r=records[i];dossierSelected=i;const cover=document.querySelector('#dossierRecordCover');cover.src=r.image;cover.alt=r.name+' cover artwork';document.querySelector('#dossierTrackYear').textContent=r.year;document.querySelector('#dossierTrackName').textContent=r.short;document.querySelector('#dossierTrackPlays').textContent=format(r.plays);[...dossierTimeline.children].forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j))});[...dossierBars.children].forEach((b,j)=>b.classList.toggle('active',j===i));const d=document.querySelector('.dossier-record-display');d.classList.remove('record-reveal');requestAnimationFrame(()=>d.classList.add('record-reveal'));chooseRecord(i)}
records.forEach((r,i)=>{const b=document.createElement('button'),im=document.createElement('img');im.src=r.image;im.alt='';b.setAttribute('aria-label',r.name+' · '+r.year);b.title=r.name+' · '+r.year;b.append(im);b.onclick=()=>chooseDossierRecord(i);dossierTimeline.append(b);const bar=document.createElement('span');bar.style.height=(Math.max(10,r.plays/maxPlays*100))+'%';bar.title=r.short+': '+format(r.plays);dossierBars.append(bar)});chooseDossierRecord(dossierSelected);
document.querySelector('#dossierTrackOpen').onclick=()=>{chooseRecord(dossierSelected);document.querySelector('#records').dataset.panel='detail';document.querySelectorAll('[data-record-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.recordView==='detail')));show('records')};
document.querySelectorAll('[data-open-impact]').forEach(b=>b.addEventListener('click',()=>{document.querySelector('#artist').dataset.panel='stats';document.querySelectorAll('[data-artist-view]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.artistView==='stats')))}));
document.querySelector('.dossier-portrait').addEventListener('click',()=>{document.querySelector('#artist').dataset.panel='bio';document.querySelectorAll('[data-artist-view]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.artistView==='bio')))});
// Each world is a five-exposure composition; the edges melt into each other rather than tiled photos.
const worlds=[
{label:'Live performance',center:['live-cover.jpg','50% 32%'],a:['era-shut-up.jpg','50% 28%'],b:['era-gold-rose.jpg','20% 25%'],c:['era-tag.jpg','50% 18%'],d:['pink.jpg','47% 28%'],color:'#2c1420'},
{label:'SHUT UP',center:['era-shut-up.jpg','50% 36%'],a:['era-thriller.jpg','65% 14%'],b:['era-afro-outdoor.jpg','50% 27%'],c:['era-afro-outdoor.jpg','48% 30%'],d:['era-skyline.jpg','74% 40%'],color:'#252e17'},
{label:'TAG',center:['era-tag.jpg','50% 22%'],a:['epk-playful.jpg','52% 30%'],b:['pink.jpg','50% 25%'],c:['epk-streetwear.jpg','50% 32%'],d:['era-shut-up.jpg','50% 25%'],color:'#321625'},
{label:'Cinematic editorial',center:['era-spotlight.jpg','51% 34%'],a:['era-gold-rose.jpg','20% 27%'],b:['era-crystal-tear.webp','50% 31%'],c:['era-monochrome.webp','69% 25%'],d:['era-blonde-lace.webp','48% 32%'],color:'#2c2118'},
{label:'Cosmic visual',center:['era-cosmic.jpg','50% 32%'],a:['era-afro-outdoor.jpg','50% 27%'],b:['era-shut-up.jpg','50% 27%'],c:['era-afro-outdoor.jpg','50% 29%'],d:['era-intensity.webp','50% 33%'],color:'#312032'},
{label:'Bayou and water',center:['era-bayou.jpg','46% 42%'],a:['era-rain.webp','51% 30%'],b:['era-submerged.webp','50% 40%'],c:['era-water-portrait.webp','50% 37%'],d:['era-crystal-tear.webp','49% 38%'],color:'#132922'}
];
// A short, continuously moving visual reel: one leading frame, one softly blended echo.
const reelShots=[
{world:0,lead:['live-cover.jpg','50% 24%'],echo:['pink.jpg','47% 27%'],side:'right'},
{world:0,lead:['pink.jpg','50% 15%'],echo:['live-cover.jpg','52% 28%'],side:'left'},
{world:0,lead:['era-pink-live-monochrome.jpg','50% 24%'],echo:['pink.jpg','50% 18%'],side:'right'},
{world:0,lead:['era-pink-crowd.jpg','39% 25%'],echo:['era-pink-live-monochrome.jpg','51% 28%'],side:'left'},
{world:1,lead:['era-shut-up.jpg','50% 30%'],echo:['era-afro-outdoor.jpg','50% 27%'],side:'right'},
{world:1,lead:['era-afro-outdoor.jpg','50% 27%'],echo:['era-thriller.jpg','65% 15%'],side:'left'},
{world:2,lead:['era-tag.jpg','50% 19%'],echo:['epk-playful.jpg','50% 29%'],side:'right'},
{world:2,lead:['epk-playful.jpg','50% 18%'],echo:['epk-streetwear.jpg','48% 24%'],side:'left'},
{world:3,lead:['era-spotlight.jpg','51% 34%'],echo:['era-crystal-tear.webp','48% 28%'],side:'right'},
{world:3,lead:['era-gold-rose.jpg','22% 26%'],echo:['era-blonde-lace.webp','50% 30%'],side:'left'},
{world:3,lead:['era-black-gown.jpg','46% 14%'],echo:['era-spotlight.jpg','50% 34%'],side:'right'},
{world:4,lead:['era-fire.jpg','49% 22%'],echo:['era-cosmic.jpg','45% 29%'],side:'left'},
{world:4,lead:['era-cosmic.jpg','45% 29%'],echo:['era-afro-outdoor.jpg','50% 27%'],side:'right'},
{world:4,lead:['era-intensity.webp','50% 33%'],echo:['era-monochrome.webp','69% 29%'],side:'left'},
{world:5,lead:['era-bayou.jpg','43% 32%'],echo:['era-submerged.webp','50% 44%'],side:'right'},
{world:5,lead:['era-rain.webp','53% 25%'],echo:['era-water-portrait.webp','50% 38%'],side:'left'}
];
const motionRoots=[document.querySelector('#livingCollage'),document.querySelector('#artistCollage')],motionReduce=matchMedia('(prefers-reduced-motion: reduce)');
let worldIndex=0,shotIndex=0,motionPaused=motionReduce.matches,worldTimer=null;
const shotDuration=3300;
function imageExposure(el,[src,pos],motion,dir){const next=document.createElement('div');next.className='collage-exposure reel-exposure '+motion;next.style.backgroundImage='url("assets/'+src+'")';next.style.backgroundPosition=pos;next.dataset.photo=src.split('.')[0];next.style.setProperty('--direction',dir);const old=el.lastElementChild;[...el.children].slice(0,-1).forEach(n=>n.remove());el.append(next);requestAnimationFrame(()=>requestAnimationFrame(()=>next.classList.add('visible')));if(old){old.classList.add('outgoing');setTimeout(()=>old.remove(),570)}}
function paintShot(index){shotIndex=(index+reelShots.length)%reelShots.length;const shot=reelShots[shotIndex],world=worlds[shot.world];worldIndex=shot.world;for(const root of motionRoots){root.style.setProperty('--world-color',world.color);root.dataset.side=shot.side;root.dataset.shot=String(shotIndex);root.style.setProperty('--reel-image','url(assets/'+shot.lead[0]+')');root.dataset.frame=String(shotIndex%3);imageExposure(root.querySelector('.collage-world-center'),shot.lead,'reel-forward',shot.side==='left'?1:-1);imageExposure(root.querySelector('.collage-world-'+(shot.side==='right'?'b':'a')),shot.echo,'reel-echo',shot.side==='left'?-1:1)}document.querySelector('#dossierHeroImage').setAttribute('aria-label','JAYCIE J · '+world.label);document.querySelectorAll('[data-portrait]').forEach((x,j)=>x.setAttribute('aria-pressed',String(j===worldIndex)));const p=document.querySelector('#reelProgress');p.classList.remove('running');void p.offsetWidth;p.classList.add('running')}
function chooseWorld(i,manual=false){paintShot(reelShots.findIndex(s=>s.world===i));if(manual){motionPaused=true;syncMotion()}}
function syncMotion(){clearInterval(worldTimer);document.body.classList.toggle('reel-paused',motionPaused);const b=document.querySelector('#collageMotion');b.textContent=motionPaused?'▶':'Ⅱ';b.setAttribute('aria-label',motionPaused?'Play visual reel':'Pause visual reel');b.setAttribute('aria-pressed',String(motionPaused));if(!motionPaused){const p=document.querySelector('#reelProgress');p.classList.remove('running');void p.offsetWidth;p.classList.add('running');worldTimer=setInterval(()=>{if((current==='cover'||current==='artist')&&!eraDialog.open&&!document.hidden)paintShot(shotIndex+1)},shotDuration)}}
document.querySelectorAll('[data-portrait]').forEach(b=>b.onclick=()=>chooseWorld(Number(b.dataset.portrait),true));document.querySelector('#collageMotion').onclick=()=>{motionPaused=!motionPaused;syncMotion()};paintShot(0);syncMotion();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current!=='cover'&&!document.querySelector('dialog[open]'))show('cover')});

// Scrub across the chronological release strip on touch or mouse.
let railGesture=null;
dossierTimeline.addEventListener('pointerdown',e=>{railGesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}});
dossierTimeline.addEventListener('pointermove',e=>{
 if(!railGesture||railGesture.id!==e.pointerId)return;
 if(!railGesture.drag){if(Math.abs(e.clientX-railGesture.x)<8||Math.abs(e.clientX-railGesture.x)<Math.abs(e.clientY-railGesture.y))return;railGesture.drag=true;dossierTimeline.setPointerCapture(e.pointerId)}
 const rect=dossierTimeline.getBoundingClientRect(),i=clamp(Math.floor((e.clientX-rect.left)/rect.width*records.length),0,records.length-1);
 if(i!==dossierSelected)chooseDossierRecord(i);
});
['pointerup','pointercancel','lostpointercapture'].forEach(evt=>dossierTimeline.addEventListener(evt,()=>{railGesture=null}));
dossierTimeline.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const i=clamp(dossierSelected+(e.key==='ArrowLeft'?-1:1),0,records.length-1);chooseDossierRecord(i);dossierTimeline.children[i].focus()});
window.updateDossierSelection=i=>{if(i!==dossierSelected)chooseDossierRecord(i)};
document.querySelectorAll('[data-venue-pin]').forEach(pin=>{const point=points[Number(pin.dataset.venuePin)];pin.style.left=point.x*100+'%';pin.style.top=point.y*100+'%'});

// In-app booking sheet; a mail client is optional for viewing and copying the contact.
const bookingDialog=document.querySelector('#bookingDialog');
const bookingEmail=document.querySelector('#bookingEmail');
const bookingStatus=document.querySelector('#bookingStatus');
document.querySelectorAll('[data-open-bookings]').forEach(button=>button.addEventListener('click',()=>{bookingStatus.textContent='';if(!bookingDialog.open)bookingDialog.showModal()}));
document.querySelector('#copyBookingEmail').addEventListener('click',async()=>{try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(bookingEmail.value);bookingStatus.textContent='Email copied.'}catch{bookingEmail.focus();bookingEmail.select();bookingEmail.setSelectionRange(0,bookingEmail.value.length);try{if(document.execCommand('copy')){bookingStatus.textContent='Email copied.';return}}catch{}bookingStatus.textContent='Email selected. Use Copy to save it.'}});
