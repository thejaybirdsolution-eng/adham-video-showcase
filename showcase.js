
'use strict';
const data=Array.isArray(window.ARCHIVE)?window.ARCHIVE:[];
const id=x=>document.getElementById(x);
const ui=Object.fromEntries(['collectMeta','filmChannel','player','filmTitle','filmSpecs','playError','prev','next','copy','copyStatus','filter','shape','results','films','screening'].map(k=>[k,id(k)]));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let current=-1;
function specs(x){return fmt(x.duration)+'  /  '+x.format;}
function setActive(){
 for(const x of ui.films.querySelectorAll('.card'))x.setAttribute('aria-current',String(Number(x.dataset.index)===current));
}
function openFilm(i,{watch=false,replace=false}={}){
 if(!data[i])return;
 const x=data[i];
 ui.playError.hidden=true;
 if(current!==i){ui.player.pause();ui.player.poster=x.poster;ui.player.src=x.src;current=i;}
 ui.filmChannel.textContent='FILE / '+x.id.slice(-2);ui.player.setAttribute('aria-label','Film player: '+x.title);ui.filmTitle.textContent=x.title;ui.filmSpecs.textContent=specs(x);
 ui.prev.disabled=i===0;ui.next.disabled=i===data.length-1;
 const dest=new URL(location.href);dest.searchParams.set('film',x.id);
 if(replace)history.replaceState(null,'',dest);else if(dest.href!==location.href)history.pushState(null,'',dest);
 setActive();
 if(watch){
  ui.screening.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  ui.player.play().catch(()=>{});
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
  const img=document.createElement('img');img.src=x.poster;img.loading='lazy';img.alt='';img.decoding='async';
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
function requested(){const code=new URL(location.href).searchParams.get('film');const canonical=code==='film-26'||code==='film-27'?'film-25':code;return canonical?data.findIndex(x=>x.id===canonical):-1;}
const initial=data.findIndex(x=>x.title==='The Glass and the Black Sun');
ui.collectMeta.textContent=data.length+' FILMS';
ui.films.addEventListener('click',e=>{const b=e.target.closest('button[data-index]');if(b){ui.player.focus({preventScroll:true});openFilm(Number(b.dataset.index),{watch:true});}});
ui.filter.addEventListener('input',render);ui.shape.addEventListener('change',render);
ui.prev.addEventListener('click',()=>openFilm(current-1));ui.next.addEventListener('click',()=>openFilm(current+1));
ui.player.addEventListener('error',()=>{if(ui.player.getAttribute('src'))ui.playError.hidden=false;});
ui.copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);ui.copy.textContent='Link copied';ui.copyStatus.textContent='Film link copied.';setTimeout(()=>ui.copy.textContent='Copy film link',2200);}catch{ui.copyStatus.textContent='Copy this film link from the address bar.';}});
addEventListener('popstate',()=>openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true}));
render();openFilm(requested()>=0?requested():Math.max(0,initial),{replace:true});
