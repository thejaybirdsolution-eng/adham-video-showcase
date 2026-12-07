'use strict';
const data=Array.isArray(window.ARCHIVE)?window.ARCHIVE:[];
const id=x=>document.getElementById(x);
const ui=Object.fromEntries(['collectMeta','filmChannel','player','filmTitle','filmSpecs','playError','prev','next','copy','copyStatus','filter','shape','results','films','screening','rotateNotice','standby','standbyImage','startFilm','collection'].map(k=>[k,id(k)]));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const coarse=matchMedia('(any-pointer: coarse)'), portrait=matchMedia('(orientation: portrait)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=-1,mobileSession='idle';
const isPhone=()=>Boolean(navigator.userAgentData?.mobile)||(coarse.matches&&Math.min(screen.width,screen.height)<=600);
const upright=()=>screen.orientation?.type?.startsWith('portrait')??portrait.matches;
function specs(x){return fmt(x.duration)+'  /  '+x.format;}
function setActive(){for(const x of ui.films.querySelectorAll('.card'))x.setAttribute('aria-current',String(Number(x.dataset.index)===current));}
function releaseMedia(){const v=ui.player;v.pause();if(v.getAttribute('src')){v.removeAttribute('src');v.load();}}
function show(mode,x){
 ui.player.hidden=mode!=='player';ui.rotateNotice.hidden=mode!=='rotate';ui.standby.hidden=mode!=='standby';
 if(mode==='standby'&&ui.standbyImage.getAttribute('src')!==x.poster)ui.standbyImage.src=x.poster;
 if(mode!=='player')ui.playError.hidden=true;
}
function bootToIndex(x){
 mobileSession='idle';releaseMedia();show('standby',x);
 try{if(ui.player.webkitDisplayingFullscreen)ui.player.webkitExitFullscreen?.();}catch{}
 if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 const url=new URL(location.href);url.hash='collection';history.replaceState(null,'',url);
 ui.collection.scrollIntoView({block:'start',behavior:'instant'});
 (ui.films.querySelector('[aria-current="true"]')||ui.filter).focus({preventScroll:true});
}
function syncPlayer({tryAfterTurn=false}={}){
 const x=data[current];if(!x)return false;
 if(isPhone()){
  if(mobileSession==='idle'){releaseMedia();show('standby',x);return false;}
  if(x.format!=='Portrait'&&upright()){
   if(mobileSession==='playing'){bootToIndex(x);return false;}
   releaseMedia();show('rotate',x);return false;
  }
 }
 const turned=!ui.rotateNotice.hidden;
 if(isPhone())mobileSession='playing';
 show('player',x);
 const v=ui.player;
 if(v.getAttribute('src')!==x.src){v.pause();v.poster=x.poster;v.src=x.src;}
 if(turned&&tryAfterTurn){v.focus({preventScroll:true});v.play().catch(()=>{});}
 return true;
}
function fullScreen(){
 const v=ui.player;
 if(document.fullscreenElement||v.webkitDisplayingFullscreen)return;
 if(document.fullscreenEnabled&&v.requestFullscreen){v.requestFullscreen().catch(()=>{});}
 else if(v.webkitSupportsFullscreen&&v.webkitEnterFullscreen){try{v.webkitEnterFullscreen();}catch{}}
}
function openFilm(i,{watch=false,activate=watch,replace=false}={}){
 if(!data[i])return;
 const x=data[i];
 if(current!==i||replace)mobileSession='idle';
 if(activate)mobileSession='waiting';
 current=i;ui.playError.hidden=true;
 ui.filmChannel.textContent='FILE / '+x.id.slice(-2);
 ui.player.setAttribute('aria-label','Film player: '+x.title);
 ui.filmTitle.textContent=x.title;ui.filmSpecs.textContent=specs(x);
 ui.prev.disabled=i===0;ui.next.disabled=i===data.length-1;
 const dest=new URL(location.href);dest.searchParams.set('film',x.id);
 if(activate&&dest.hash==='#collection')dest.hash='screening';
 if(replace)history.replaceState(null,'',dest);else if(dest.href!==location.href)history.pushState(null,'',dest);
 setActive();const playable=syncPlayer();
 if(watch||(activate&&isPhone())){
  ui.screening.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  if(playable&&watch){
   ui.player.focus({preventScroll:true});ui.player.play().catch(()=>{});
   if(isPhone()&&x.format!=='Portrait')fullScreen();
  }else if(!playable){ui.rotateNotice.focus({preventScroll:true});}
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
const initial=data.findIndex(x=>x.id==='film-36');
ui.collectMeta.textContent=data.length+' FILMS';
ui.films.addEventListener('click',e=>{const b=e.target.closest('button[data-index]');if(b)openFilm(Number(b.dataset.index),{watch:true});});
ui.filter.addEventListener('input',render);ui.shape.addEventListener('change',render);
ui.prev.addEventListener('click',()=>openFilm(current-1,{activate:true}));ui.next.addEventListener('click',()=>openFilm(current+1,{activate:true}));ui.startFilm.addEventListener('click',()=>openFilm(current,{watch:true}));
ui.player.addEventListener('error',()=>{if(!ui.player.hidden&&ui.player.getAttribute('src'))ui.playError.hidden=false;});
ui.player.addEventListener('contextmenu',e=>e.preventDefault());
ui.copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);ui.copy.textContent='Link copied';ui.copyStatus.textContent='Film link copied.';setTimeout(()=>ui.copy.textContent='Copy film link',2200);}catch{ui.copyStatus.textContent='Copy this film link from the address bar.';}});
const resync=()=>syncPlayer({tryAfterTurn:true});
portrait.addEventListener('change',resync);coarse.addEventListener('change',resync);
screen.orientation?.addEventListener('change',resync);addEventListener('resize',resync);
ui.player.addEventListener('webkitendfullscreen',resync);document.addEventListener('fullscreenchange',resync);
addEventListener('popstate',()=>openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true}));
render();openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true});
