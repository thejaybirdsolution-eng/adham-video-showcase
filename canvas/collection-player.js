'use strict';
const data=Array.isArray(window.ARCHIVE_FILMS)?window.ARCHIVE_FILMS:[];
const id=x=>document.getElementById(x);
const ui=Object.fromEntries(['collectMeta','filmChannel','player','filmTitle','filmSpecs','playError','prev','next','copy','copyStatus','filter','shape','category','results','films','screening','rotateNotice','standby','standbyImage','startFilm','collection','filmNotes','moodFilter','moodOptions','resetMood'].map(k=>[k,id(k)]));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const coarse=matchMedia('(any-pointer: coarse)'), portrait=matchMedia('(orientation: portrait)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=-1, session='idle', native=false, attempt=0;
const theatre=ui.player.parentElement;
const v=ui.player;
const isPhone=()=>Boolean(navigator.userAgentData?.mobile)||(coarse.matches&&Math.min(screen.width,screen.height)<=600);
const upright=()=>screen.orientation?.type?.startsWith('portrait')??portrait.matches;
const fits=x=>!(isPhone()&&x.format!=='Portrait'&&upright());
const standard=()=>typeof theatre.requestFullscreen==='function'&&document.fullscreenEnabled!==false;
const fullscreen=()=>document.fullscreenElement===theatre||document.fullscreenElement===v||native||v.webkitDisplayingFullscreen===true;
const moodOrder=['Sad','Joyful','Tender','Hopeful','Bittersweet','Reflective','Motivating','Unsettling','Weird','High energy','Occult imagery','Symbolic','Geometric'];
const pickedMoods=new Set();
const moodCounts=new Map();
for(const film of data)for(const mood of film.moods)moodCounts.set(mood,(moodCounts.get(mood)||0)+1);
function filmMetadata(film,compact=false){
 const d=document.createElement(compact?'span':'p');d.className='filmDescription';d.textContent=film.description;
 const key=document.createElement('span');key.className='sourceLabel';
 key.textContent='Source prompt '+String(film.sourcePrompt.number).padStart(2,'0');
 const summary=document.createElement('span');summary.className='sourceSummary';summary.textContent=film.sourcePrompt.publicSummary;
 const src=document.createElement(compact?'span':'p');src.className='filmSource';src.append(key,' · ',summary);
 const moods=document.createElement('span');moods.className='filmMoods';
 for(const mood of film.moods){const tag=document.createElement('span');tag.className='filmMood';tag.textContent=mood;moods.append(tag);}
 return [d,src,moods];
}
function addMoodControls(){
 for(const mood of moodOrder.filter(m=>moodCounts.has(m))){
  const button=document.createElement('button');
  button.type='button';button.dataset.mood=mood;button.setAttribute('aria-pressed','false');
  button.append(mood);const count=document.createElement('span');count.className='moodCount';
  count.setAttribute('aria-hidden','true');count.textContent=moodCounts.get(mood);button.append(count);
  button.addEventListener('click',()=>{
   if(pickedMoods.has(mood))pickedMoods.delete(mood);else pickedMoods.add(mood);
   button.setAttribute('aria-pressed',String(pickedMoods.has(mood)));
   ui.resetMood.hidden=pickedMoods.size===0;
   render();
  });
  ui.moodOptions.append(button);
 }
 ui.resetMood.addEventListener('click',()=>{
  pickedMoods.clear();
  ui.moodOptions.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed','false'));
  ui.moodOptions.querySelector('button')?.focus({preventScroll:true});
  ui.resetMood.hidden=true;render();
 });
 ui.moodFilter.hidden=!ui.moodOptions.childElementCount;
}
function specs(x){return fmt(x.duration)+'  /  '+x.format;}
function setActive(){for(const x of ui.films.querySelectorAll('.card'))x.setAttribute('aria-current',String(Number(x.dataset.index)===current));}
function message(text){ui.playError.textContent=text;ui.playError.hidden=!text;}
function releaseMedia(){v.pause();if(v.hasAttribute('src')){v.removeAttribute('src');v.load();}}
function show(mode,x){
 theatre.classList.toggle('nativePreparing',mode==='native');
 v.hidden=mode!=='player'&&mode!=='native';v.controls=mode==='player';
 ui.rotateNotice.hidden=mode!=='rotate';ui.standby.hidden=mode!=='standby'&&mode!=='native';
 if(!ui.standby.hidden&&ui.standbyImage.getAttribute('src')!==x.poster)ui.standbyImage.src=x.poster;
}
function closeFullscreen(){
 try{if(native||v.webkitDisplayingFullscreen)v.webkitExitFullscreen?.();}catch{}
 if(document.fullscreenElement===theatre||document.fullscreenElement===v)document.exitFullscreen?.().catch(()=>{});
}
function endSession(toIndex=false){
 const x=data[current];
 if(!x)return;
 session='idle';attempt++;v.pause();closeFullscreen();native=false;releaseMedia();show('standby',x);
 if(toIndex){
  const url=new URL(location.href);url.hash='collection';history.replaceState(null,'',url);
  ui.collection.scrollIntoView({block:'start',behavior:'instant'});
  (ui.films.querySelector('[aria-current="true"]')||ui.filter).focus({preventScroll:true});
 }
}
function prepare(x){
 if(v.getAttribute('src')!==x.src){releaseMedia();v.poster=x.poster;v.src=x.src;}
}
function fullscreenEntered(){
 const x=data[current];
 if(!x||!fullscreen())return;
 if(!fits(x)||session==='idle'){endSession(true);return;}
 if(session==='playing')return;
 session='playing';show('player',x);prepare(x);
 v.focus({preventScroll:true});v.play().catch(()=>{});
}
function unavailable(text){
 endSession(false);message(text);ui.startFilm.focus({preventScroll:true});
}
function requestPlayback(){
 const x=data[current];if(!x)return;
 message('');
 if(!fits(x)){session='rotate';releaseMedia();show('rotate',x);ui.rotateNotice.focus({preventScroll:true});return;}
 if(fullscreen()){fullscreenEntered();return;}
 if(session==='entering')return;
 if(standard()){
  session='entering';const n=++attempt;
  const fail=()=>{if(attempt===n&&session==='entering')unavailable('Could not open full screen. Tap Play full screen to try again, or open this page in your browser.');};
  try{Promise.resolve(theatre.requestFullscreen()).then(()=>{if(attempt===n)fullscreenEntered();},fail);}catch{fail();}
  setTimeout(()=>{if(!fullscreen())fail();},2500);
  return;
 }
 if(typeof v.webkitEnterFullscreen==='function'){
  session='nativeReady';show('native',x);prepare(x);
  if(v.readyState<1){
   v.load();
   message('Getting the film ready. Tap Play full screen again when it is ready.');
   return;
  }
  session='entering';const n=++attempt;
  try{v.webkitEnterFullscreen();}catch{if(attempt===n)unavailable('Could not open full screen. Try opening this page in Safari or Chrome.');}
  setTimeout(()=>{if(attempt===n&&session==='entering'&&!fullscreen())unavailable('Full screen did not open. Tap Play full screen to try again.');},2500);
  return;
 }
 unavailable('This browser cannot open the film full screen. Try opening the page directly in a browser instead of inside an app.');
}
function syncPlayer(){
 const x=data[current];if(!x)return;
 if(session==='playing'&&!fullscreen()){endSession(true);return;}
 if(session==='playing'||session==='entering'){
  if(!fits(x))endSession(true);
  return;
 }
 if(session==='rotate'&&fits(x)){session='idle';show('standby',x);ui.startFilm.focus({preventScroll:true});return;}
 if(session==='nativeReady'&&!fits(x)){releaseMedia();session='rotate';show('rotate',x);}
}
function openFilm(i,{watch=false,activate=watch,replace=false}={}){
 if(!data[i])return;
 const x=data[i];if(current>=0&&(current!==i||replace))endSession(false);
 current=i;message('');
 ui.filmChannel.textContent='FILE / '+x.id.slice(-2);
 v.setAttribute('aria-label','Film player: '+x.title);
 ui.filmTitle.textContent=x.title;ui.filmSpecs.textContent=specs(x);
 ui.filmNotes.replaceChildren(...filmMetadata(x));
 ui.prev.disabled=i===0;ui.next.disabled=i===data.length-1;
 const dest=new URL(location.href);dest.searchParams.set('film',x.id);
 if(activate&&dest.hash==='#collection')dest.hash='screening';
 if(replace)history.replaceState(null,'',dest);else if(dest.href!==location.href)history.pushState(null,'',dest);
 setActive();if(session==='idle')show('standby',x);
 if(activate){
  ui.screening.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  if(watch||!fits(x))requestPlayback();else ui.startFilm.focus({preventScroll:true});
 }
}
function render(){
 const search=ui.filter.value.trim().toLowerCase(),shape=ui.shape.value,category=ui.category.value;
 const out=document.createDocumentFragment();let count=0;
 data.forEach((x,i)=>{
  const note=[x.title,x.description,x.sourcePrompt.publicSummary,'source prompt '+String(x.sourcePrompt.number).padStart(2,'0'),...x.moods].join(' ').toLowerCase();
  if((search&&!note.includes(search))||(shape&&shape!==x.format)||(category&&category!==x.category)||(pickedMoods.size&&!x.moods.some(m=>pickedMoods.has(m))))return;
  count++;
  const b=document.createElement('button');b.type='button';b.className='card';b.dataset.index=String(i);
  const art=document.createElement('span');art.className='art';
  const img=document.createElement('img');img.src=x.poster;img.loading='lazy';img.alt='';img.decoding='async';img.draggable=false;
  const index=document.createElement('span');index.className='index';index.textContent=x.id.slice(-2);
  const caption=document.createElement('span');caption.className='caption';
  const title=document.createElement('strong');title.textContent=x.title;
  const spec=document.createElement('span');spec.className='spec';spec.textContent=x.category+'  /  '+specs(x);
  art.append(img,index);caption.append(title,spec,...filmMetadata(x,true));b.append(art,caption);out.append(b);
 });
 ui.films.replaceChildren(out);
 ui.results.textContent=count?count+' of '+data.length+' films':'No films match these filters.';
 setActive();
 ui.films.dispatchEvent(new Event('catalogue-filtered'));
}
function requested(){
 const code=new URL(location.href).searchParams.get('film');
 const canonical=code==='film-26'||code==='film-27'?'film-25':code;
 return canonical?data.findIndex(x=>x.id===canonical):-1;
}
const initial=data.findIndex(x=>x.id==='surface-13');
ui.collectMeta.textContent=data.length+' FILMS';
ui.films.addEventListener('click',e=>{const b=e.target.closest('button[data-index]');if(b)openFilm(Number(b.dataset.index),{watch:true});});
ui.filter.addEventListener('input',render);ui.shape.addEventListener('change',render);ui.category.addEventListener('change',render);
ui.prev.addEventListener('click',()=>openFilm(current-1,{activate:true}));ui.next.addEventListener('click',()=>openFilm(current+1,{activate:true}));ui.startFilm.addEventListener('click',requestPlayback);
ui.player.addEventListener('error',()=>{if(!ui.player.hidden&&ui.player.getAttribute('src')){endSession(false);message('The film could not load. Tap Play full screen to try again.');}});
ui.player.addEventListener('contextmenu',e=>e.preventDefault());
ui.copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);ui.copy.textContent='Link copied';ui.copyStatus.textContent='Film link copied.';setTimeout(()=>ui.copy.textContent='Copy film link',2200);}catch{ui.copyStatus.textContent='Copy this film link from the address bar.';}});
const resync=()=>syncPlayer();
portrait.addEventListener('change',resync);coarse.addEventListener('change',resync);
screen.orientation?.addEventListener('change',resync);addEventListener('orientationchange',resync);addEventListener('resize',resync);
v.addEventListener('loadedmetadata',()=>{if(session==='nativeReady')message('');});
v.addEventListener('webkitbeginfullscreen',()=>{native=true;fullscreenEntered();});
v.addEventListener('webkitendfullscreen',()=>{native=false;if(session==='playing'||session==='entering')endSession(true);});
document.addEventListener('fullscreenchange',()=>{if(fullscreen())fullscreenEntered();else syncPlayer();});
for(const type of ['play','playing'])v.addEventListener(type,()=>{
 const x=data[current];if(!x||!fullscreen()||!fits(x)||session!=='playing'){
  v.pause();if(session==='playing')endSession(true);
 }
});
addEventListener('pagehide',()=>endSession(false));
addEventListener('popstate',()=>openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true}));
addMoodControls();render();openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true});
