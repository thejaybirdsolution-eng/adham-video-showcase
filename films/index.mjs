import {root,getBatches,getJSON,rows,visible,batchNav} from './registry.mjs';
const id=x=>document.getElementById(x);
const ui=Object.fromEntries(['search','sort','batch','mood','format','category','controls','grid','results','total','batches','runtime','viewer','film-title','film-desc','film-batch','film-detail','theatre','still','video','play','close','message','in-batch'].map(k=>[k,id(k)]));
const fields=['search','sort','batch','mood','format','category'];let films=[],failed=[],active=null,state='idle',sequence=0,invoker=null,native=false;
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const options=(node,arr)=>arr.forEach(([v,t])=>node.append(new Option(t,v)));
const unique=x=>[...new Set(x)].sort((a,b)=>a.localeCompare(b));
function toFilm(f){const u=new URL(location.href);u.searchParams.set('film',f.key);return u}
function selectOptions(batches){
 options(ui.batch,batches.map(b=>[String(b.number),'Batch '+b.number+' · '+b.title]));
 for (const [key,list] of [['mood',films.flatMap(f=>f.moods)],['format',films.map(f=>f.format)],['category',films.map(f=>f.category)]])options(ui[key],unique(list).map(x=>[x,x]));
}
function syncForm(){
 const q=new URL(location.href).searchParams;
 for(const k of fields){const v=q.get(k);if(v!==null&&(k==='search'||[...ui[k].options].some(o=>o.value===v)))ui[k].value=v;}
}
function remember(){
 const u=new URL(location.href);
 for(const k of fields){const v=ui[k].value;if(v&&(k!=='sort'||v!=='latest'))u.searchParams.set(k,v); else u.searchParams.delete(k);}
 history.replaceState(null,'',u);
}
const make=(name,cls,text)=>{const t=document.createElement(name);if(cls)t.className=cls;if(text!==undefined)t.textContent=text;return t};
function card(f){
 const tile=make('article','tile');tile.dataset.film=f.key;
 const art=make('button','tile-art');art.type='button';art.setAttribute('aria-label','Preview '+f.title);
 const pic=make('img');pic.src=f.poster;pic.alt='';pic.loading='lazy';pic.decoding='async';pic.draggable=false;
 pic.addEventListener('error',()=>{pic.hidden=true;},{once:true});
 art.append(pic,make('span','play-dot','Preview'));art.onclick=()=>openFilm(f,art);
 const body=make('div','tile-copy');body.append(make('div','detail','Batch '+f.batch.number+' · '+time(f.duration)+' · '+f.format));
 const h=make('h2');const link=make('a','',f.title);link.href=toFilm(f);link.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();openFilm(f,link);}};h.append(link);body.append(h,make('p','',f.description));
 const tags=make('div','tags');for(const label of f.moods){const b=make('button','',label);b.type='button';b.setAttribute('aria-label','Filter by '+label);b.onclick=()=>{ui.mood.value=label;remember();render();ui.mood.focus();};tags.append(b);}
 body.append(tags);tile.append(art,body);return tile;
}
function render(){
 const term=Object.fromEntries(fields.map(x=>[x,ui[x].value]));const list=visible(films,term);const d=document.createDocumentFragment();list.forEach(f=>d.append(card(f)));
 ui.grid.replaceChildren(d);
 let msg=films.length?list.length+' of '+films.length+' films':'No film catalogs could be loaded.';
 if(films.length&&!list.length)msg+=' · Try clearing a filter.';
 if(failed.length)msg+=' · '+failed.join(', ')+' could not be loaded. Reload to retry.';
 ui.results.textContent=msg;
}
function openFilm(f,opener=null,rememberFilm=true){
 stop();active=f;invoker=opener;
 ui['film-title'].textContent=f.title;ui['film-desc'].textContent=f.description;
 ui['film-batch'].textContent='BATCH '+f.batch.number+' / '+f.batch.title;
 ui['film-detail'].textContent=[time(f.duration),f.format,f.category,...f.moods].join(' · ');
 ui.still.src=f.poster;ui['in-batch'].href=f.link;
 ui.video.setAttribute('aria-label','Film player: '+f.title);
 if(!ui.viewer.open)ui.viewer.showModal();ui.play.focus({preventScroll:true});
 if(rememberFilm)history.replaceState(null,'',toFilm(f));
}
const smallTouch=matchMedia('(any-pointer: coarse)'),portrait=matchMedia('(orientation: portrait)');
const isPhone=()=>Boolean(navigator.userAgentData?.mobile)||(smallTouch.matches&&Math.min(screen.width,screen.height)<=600);
const upright=()=>screen.orientation?.type?.startsWith('portrait')??portrait.matches;
const fits=()=>!!active&&!(isPhone()&&active.format!=='Portrait'&&upright());
const full=()=>document.fullscreenElement===ui.theatre||document.fullscreenElement===ui.video||native||ui.video.webkitDisplayingFullscreen===true;
function stop(text=''){
 state='idle';sequence++;ui.video.pause();
 if(full()){try{if(native||ui.video.webkitDisplayingFullscreen)ui.video.webkitExitFullscreen?.();else document.exitFullscreen?.().catch(()=>{});}catch{}}
 native=false;ui.video.hidden=true;ui.still.hidden=false;
 if(ui.video.hasAttribute('src')){ui.video.removeAttribute('src');ui.video.load();}
 ui.message.textContent=text;ui.play.disabled=false;
}
function started(){
 if(!full()||!active||!ui.viewer.open||!fits()||!['entering','playing'].includes(state)){if(full())stop();return;}
 if(state==='playing')return;
 state='playing';ui.video.hidden=false;ui.still.hidden=true;ui.video.focus({preventScroll:true});
 ui.video.play().catch(()=>{if(state==='playing')ui.message.textContent='Use the video controls to start playback.';});
}
function request(){
 if(!active||state==='entering'||state==='playing')return;
 if(!fits()){state='rotate';ui.message.textContent='Rotate your phone to landscape to watch this film.';return;}
 ui.message.textContent='';
 if(ui.video.getAttribute('src')!==active.src){ui.video.src=active.src;ui.video.poster=active.poster;}
 const standard=typeof ui.theatre.requestFullscreen==='function'&&document.fullscreenEnabled!==false;
 const fallback=typeof ui.video.webkitEnterFullscreen==='function';
 if(!standard&&!fallback){stop('This browser does not allow full screen. Open the page in your browser instead of inside an app.');return;}
 if(!standard&&fallback&&ui.video.readyState<1){ui.video.preload='metadata';ui.video.load();ui.message.textContent='Getting the film ready. Tap Play full screen again in a moment.';return;}
 state='entering';const n=++sequence;
 const reject=()=>{if(sequence===n&&state==='entering')stop('Could not enter full screen. Try again or open the film in its batch.');};
 try{if(standard)Promise.resolve(ui.theatre.requestFullscreen()).then(()=>{if(sequence===n)started();},reject);else{ui.video.hidden=false;ui.video.webkitEnterFullscreen();}}catch{reject();}
 setTimeout(()=>{if(!full())reject();},2700);
}
function geometry(){
 if(state==='rotate'&&fits()){state='idle';ui.message.textContent='Ready to play full screen.';}
 if((state==='playing'||state==='entering')&&!fits())stop('Rotate back to landscape to watch again.');
}
document.addEventListener('fullscreenchange',()=>{if(full())started();else if(state==='playing')stop();});
ui.video.addEventListener('webkitbeginfullscreen',()=>{native=true;started();});
ui.video.addEventListener('webkitendfullscreen',()=>{native=false;if(state==='playing'||state==='entering')stop();});
ui.video.addEventListener('playing',()=>{if(!full()||!fits())stop();});
ui.video.addEventListener('ended',()=>stop());
ui.video.addEventListener('error',()=>{if(ui.video.hasAttribute('src')&&state!=='idle')stop('This film could not load. Try opening it in its batch.');});
portrait.addEventListener('change',geometry);screen.orientation?.addEventListener('change',geometry);window.addEventListener('resize',geometry);
ui.play.onclick=request;ui.close.onclick=()=>ui.viewer.close();
ui.viewer.addEventListener('close',()=>{stop();const u=new URL(location.href);u.searchParams.delete('film');history.replaceState(null,'',u);invoker?.focus({preventScroll:true});active=null;});
ui.controls.addEventListener('submit',e=>e.preventDefault());
ui.controls.addEventListener('reset',()=>queueMicrotask(()=>{remember();render();}));
for(const key of fields)ui[key].addEventListener(key==='search'?'input':'change',()=>{remember();render();});
try{
 const batches=await getBatches();batchNav(document.querySelector('.batch-nav'),batches);
 const entries=await Promise.allSettled(batches.map(async b=>rows(b,await getJSON(new URL('catalog.json',b.base)))));
 entries.forEach((e,i)=>{if(e.status==='fulfilled')films.push(...e.value);else failed.push('Batch '+batches[i].number);});
 ui.total.textContent=films.length;ui.batches.textContent=batches.length;
 const length=films.reduce((s,f)=>s+f.duration,0);ui.runtime.textContent=(length>=3600?Math.floor(length/3600)+'h ':'')+Math.floor(length%3600/60)+'m';
 const frames=['film-36','depth-04','surface-13','reframe-18'].map(code=>films.find(x=>x.id===code)).filter(Boolean);
 document.querySelectorAll('.contact').forEach((holder,i)=>{const f=frames[i]||films[i];if(f){const im=make('img');im.alt='';im.src=f.poster;im.decoding='async';holder.append(im);}});
 selectOptions(batches);syncForm();render();
 const requested=new URL(location.href).searchParams.get('film');const chosen=films.find(f=>f.key===requested);if(chosen)openFilm(chosen,null,false);
}catch{ui.results.textContent='The film catalog could not load. Use the batch links above, or reload to try again.';}
