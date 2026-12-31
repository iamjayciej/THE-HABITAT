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

const mapEl=document.querySelector('#atlasMap'),index=document.querySelector('#venueIndex'),venueInfo=document.querySelector('#venueInfo');
let selected=10,region='us',atlas=null,markers=[],venuePopup=null;
const florida=venues.map((v,i)=>i).filter(i=>i<=10||i>=14);
function boundsOf(ids){const b=new maplibregl.LngLatBounds();ids.forEach(i=>b.extend([venues[i].lng,venues[i].lat]));return b}
function initAtlas(){
  if(atlas){atlas.resize();return}
  if(!window.maplibregl)return;
  atlas=new maplibregl.Map({container:'atlasMap',style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,attribution:'© OpenStreetMap contributors'}},layers:[{id:'osm',type:'raster',source:'osm',paint:{'raster-saturation':-0.55,'raster-contrast':0.08,'raster-brightness-min':0.12}}]},center:[-86,31],zoom:3.6,attributionControl:{compact:true}});
  atlas.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
  atlas.scrollZoom.enable();
  venues.forEach((v,i)=>{
    const el=document.createElement('button');el.type='button';
    el.className='photo-map-pin'+(i===10?' festival-pin':'')+(i===selected?' selected':'');
    el.innerHTML='<img src="'+v.photo+'" alt=""><span class="pin-badge">'+(i===10?'★':(i+1))+'</span>';
    el.title=v.name+' — '+v.city;el.setAttribute('aria-label',v.name+', '+v.city);
    el.onclick=e=>{e.stopPropagation();selectVenue(i)};
    markers.push(new maplibregl.Marker({element:el}).setLngLat([v.lng,v.lat]).addTo(atlas));
  });
  atlas.on('load',()=>{atlas.fitBounds([[-125,24],[-66,50]],{padding:24,duration:0})});
}
function renderPins(){initAtlas();markers.forEach((m,i)=>m.getElement().classList.toggle('selected',i===selected))}
function setRegion(next){
  region=next;initAtlas();
  document.querySelector('#overview').setAttribute('aria-pressed',String(next==='us'));
  document.querySelector('#flZoom').setAttribute('aria-pressed',String(next==='florida'));
  document.querySelector('#atlasHint').textContent=next==='us'?'Tap a photo to explore a performance. Drag to move, scroll or pinch to zoom.':'South Florida · all 15 venues, every pin individual. Tap one.';
  if(venuePopup){venuePopup.remove();venuePopup=null} if(atlas)atlas.fitBounds(next==='florida'?boundsOf(florida):[[-125,24],[-66,50]],{padding:next==='florida'?64:24,duration:1400});
}
function selectVenue(i){
  selected=(i+venues.length)%venues.length;const v=venues[selected];
  document.querySelectorAll('#venueDirectory button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));
  [...index.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));
  initAtlas();renderPins();
  if(!atlas)return;
  atlas.flyTo({center:[v.lng,v.lat],zoom:9,offset:[0,-60],duration:900,essential:true});
  if(venuePopup)venuePopup.remove();
  const card=document.createElement('div');card.className='venue-map-card';
  const im=document.createElement('img');im.src=v.photo;im.alt=v.photoAlt||v.name;
  const body=document.createElement('div');body.className='vmc-body';
  const kick=document.createElement('p');kick.className='vmc-kick';kick.textContent=(selected===10?'★ FIRST FESTIVAL · ':'')+'VENUE '+(selected+1)+' / '+venues.length;
  const name=document.createElement('h3');name.textContent=v.name;
  const city=document.createElement('p');city.className='vmc-city';city.textContent=v.city;
  body.append(kick,name,city);
  if(v.event){const ev=document.createElement('p');ev.className='vmc-event';ev.textContent=v.event;body.append(ev)}
  if(v.approximate&&v.address){const ad=document.createElement('p');ad.className='vmc-event';ad.textContent='Historical address: '+v.address+' (approximate pin)';body.append(ad)}
  const step=document.createElement('div');step.className='vmc-step';
  const prev=document.createElement('button');prev.type='button';prev.textContent='←';prev.setAttribute('aria-label','Previous venue');prev.onclick=()=>selectVenue(selected-1);
  const next=document.createElement('button');next.type='button';next.textContent='→';next.setAttribute('aria-label','Next venue');next.onclick=()=>selectVenue(selected+1);
  step.append(prev,next);body.append(step);
  card.append(im,body);
  let ov=document.querySelector('#venueOverlay');if(!ov){ov=document.createElement('div');ov.id='venueOverlay';mapEl.parentElement.style.position='relative';mapEl.parentElement.append(ov)}ov.innerHTML='';const x=document.createElement('button');x.textContent='×';x.className='vo-close';x.onclick=()=>{ov.remove()};ov.append(x,card);venuePopup={remove:()=>ov.remove()};
}
venues.forEach((v,i)=>{let b=document.createElement('button');b.textContent=v.name;b.onclick=()=>selectVenue(i);index.append(b);let d=document.createElement('button'),im=document.createElement('img'),label=document.createElement('span');im.src=v.photo;im.alt='';label.textContent=v.name;d.append(im,label);d.onclick=()=>{document.querySelector('#directoryDialog').close();selectVenue(i)};document.querySelector('#venueDirectory').append(d)});
document.querySelector('#overview').onclick=()=>setRegion('us');document.querySelector('#flZoom').onclick=()=>setRegion('florida');document.querySelectorAll('[data-atlas-region]').forEach(b=>b.onclick=()=>b.dataset.atlasRegion==='florida'?setRegion('florida'):selectVenue(Number(b.dataset.atlasRegion)));document.querySelector('#allPhotos').onclick=()=>document.querySelector('#directoryDialog').showModal();document.querySelector('#overview').setAttribute('aria-pressed','true');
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
