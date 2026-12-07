'use strict';
const data=Array.isArray(window.ARCHIVE)?window.ARCHIVE:[];
const id=x=>document.getElementById(x);
const ui=Object.fromEntries(['collectMeta','filmChannel','player','filmTitle','filmSpecs','playError','prev','next','copy','copyStatus','filter','shape','results','films','screening','rotateNotice'].map(k=>[k,id(k)]));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const coarse=matchMedia('(any-pointer: coarse)'), portrait=matchMedia('(orientation: portrait)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=-1, resumeAt=0, revision=0;
const isPhone=()=>Boolean(navigator.userAgentData?.mobile)||(coarse.matches&&Math.min(screen.width,screen.height)<=600);
const upright=()=>screen.orientation?.type?.startsWith('portrait')??portrait.matches;
function specs(x){return fmt(x.duration)+'  /  '+x.format;}
function setActive(){
 for(const x of ui.films.querySelectorAll('.card'))x.setAttribute('aria-current',String(Number(x.dataset.index)===current));
}
function syncPlayer(selected=false){
 const x=data[current];if(!x)return false;
 const blocked=isPhone()&&x.format!=='Portrait'&&upright();
 const wasBlocked=!ui.rotateNotice.hidden;
 ui.player.hidden=blocked;
 ui.rotateNotice.hidden=!blocked;
 if(blocked){
  if(ui.player.getAttribute('src')){
   if(!selected&&Number.isFinite(ui.player.currentTime))resumeAt=ui.player.currentTime;
   revision++;
   ui.player.pause();
   ui.player.removeAttribute('src');
   ui.player.load();
  }
  ui.playError.hidden=true;
  if(!wasBlocked&&document.fullscreenElement?.contains(ui.player))document.exitFullscreen?.().catch(()=>{});
  return false;
 }
 if(selected||ui.player.getAttribute('src')!==x.src){
  const v=ui.player, token=++revision;
  v.pause();v.poster=x.poster;
  const t=resumeAt;resumeAt=0;
  if(t>0)v.addEventListener('loadedmetadata',()=>{
   if(token===revision&&v.getAttribute('src')===x.src&&Number.isFinite(v.duration)&&t<v.duration)v.currentTime=t;
  },{once:true});
  v.src=x.src;
 }
 return true;
}
function fullScreen(){
 const v=ui.player;
 if(document.fullscreenElement||v.webkitDisplayingFullscreen)return;
 if(document.fullscreenEnabled&&v.requestFullscreen){v.requestFullscreen().catch(()=>{});}
 else if(v.webkitSupportsFullscreen&&v.webkitEnterFullscreen){try{v.webkitEnterFullscreen();}catch{}}
}
function openFilm(i,{watch=false,replace=false}={}){
 if(!data[i])return;
 const x=data[i], changed=current!==i;
 current=i;if(changed)resumeAt=0;
 ui.playError.hidden=true;
 ui.filmChannel.textContent='FILE / '+x.id.slice(-2);
 ui.player.setAttribute('aria-label','Film player: '+x.title);
 ui.filmTitle.textContent=x.title;ui.filmSpecs.textContent=specs(x);
 ui.prev.disabled=i===0;ui.next.disabled=i===data.length-1;
 const dest=new URL(location.href);dest.searchParams.set('film',x.id);
 if(replace)history.replaceState(null,'',dest);else if(dest.href!==location.href)history.pushState(null,'',dest);
 setActive();
 const playable=syncPlayer(changed);
 if(watch){
  ui.screening.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  if(playable){
   ui.player.focus({preventScroll:true});
   ui.player.play().catch(()=>{});
   if(isPhone()&&x.format!=='Portrait')fullScreen();
  }else{ui.rotateNotice.focus({preventScroll:true});}
 }
}
function render(){
 const search=ui.filter.value.trim().toLowerCase(),shape=ui.shape.value;
 const out=document.createDocumentFragment();let count=0;
 data.forEach((x,i)=>{
  if((search&&!x.title.toLowerCase().includes(search))||(shape&&shape!==x.format))return;
  count++;
  const b=document.createElement('button');b.type='button';b.className='card';b.dataset.index=String(i);
  const art=document.createElement('span');art.className='art';
  const img=document.createElement('img');img.src=x.poster;img.loading='lazy';img.alt='';img.decoding='async';img.draggable=false;
  const index=document.createElement('span');index.className='index';index.textContent=x.id.slice(-2);
  const caption=document.createElement('span');caption.className='caption';
  const title=document.createElement('strong');title.textContent=x.title;
  const spec=document.createElement('span');spec.className='spec';spec.textContent=specs(x);
  art.append(img,index);caption.append(title,spec);b.append(art,caption);out.append(b);
 });
 ui.films.replaceChildren(out);
 ui.results.textContent=count?count+' of '+data.length+' films':'No films match these filters.';
 setActive();
}
function requested(){
 const code=new URL(location.href).searchParams.get('film');
 const canonical=code==='film-26'||code==='film-27'?'film-25':code;
 return canonical?data.findIndex(x=>x.id===canonical):-1;
}
const initial=data.findIndex(x=>x.title==='The Glass and the Black Sun');
ui.collectMeta.textContent=data.length+' FILMS';
ui.films.addEventListener('click',e=>{const b=e.target.closest('button[data-index]');if(b)openFilm(Number(b.dataset.index),{watch:true});});
ui.filter.addEventListener('input',render);ui.shape.addEventListener('change',render);
ui.prev.addEventListener('click',()=>openFilm(current-1));ui.next.addEventListener('click',()=>openFilm(current+1));
ui.player.addEventListener('error',()=>{if(!ui.player.hidden&&ui.player.getAttribute('src'))ui.playError.hidden=false;});
ui.player.addEventListener('contextmenu',e=>e.preventDefault());
ui.copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);ui.copy.textContent='Link copied';ui.copyStatus.textContent='Film link copied.';setTimeout(()=>ui.copy.textContent='Copy film link',2200);}catch{ui.copyStatus.textContent='Copy this film link from the address bar.';}});
const resync=()=>syncPlayer();
portrait.addEventListener('change',resync);coarse.addEventListener('change',resync);
screen.orientation?.addEventListener('change',resync);addEventListener('resize',resync);
ui.player.addEventListener('webkitendfullscreen',resync);document.addEventListener('fullscreenchange',resync);
addEventListener('popstate',()=>openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true}));
render();openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true});
