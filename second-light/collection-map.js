'use strict';
(()=>{
const $=s=>document.getElementById(s);
const films=Array.isArray(window.ARCHIVE_FILMS)?window.ARCHIVE_FILMS:[];
const filter=$('filter'),shape=$('shape'),wall=$('films'),map=$('filmMap');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
if(films.length){
 const seconds=films.reduce((t,x)=>t+x.duration,0);
 $('totalRuntime').textContent=Math.floor(seconds/60)+' MIN '+String(seconds%60).padStart(2,'0')+' SEC';
}
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.defaultPrevented&&!document.fullscreenElement&&!document.getElementById('player')?.webkitDisplayingFullscreen&&!e.target.closest?.('input,textarea,select,[contenteditable]')){
  e.preventDefault();filter.focus();filter.select();
 }
});
/* An accessible catalogue view backed by the same order and filters as the wall. */
const points=$('mapPoints'), wires=$('mapLines'), mapPlay=$('mapPlay'), controls=$('viewControls');
const wallButton=$('wallButton'),mapButton=$('mapButton'),jump=$('jumpMap');
const angle=Math.PI*(3-Math.sqrt(5));
const coords=films.map((x,i)=>{
 const r=Math.sqrt((i+.19)/Math.max(1,films.length-.26));
 const th=i*angle+.66;
 return {x:50+Math.cos(th)*r*41,y:53+Math.sin(th)*r*32,type:x.format==='Portrait'?'tall':x.format==='Square'?'square':'wide'};
});
let mapShown=false, selected=-1, allowed=[], nodes=[];
const ns='http://www.w3.org/2000/svg';
function vector(name,attrs){const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;}
function drawMap(){
 const q=document.createDocumentFragment();
 for(const r of [13,22,32,40])q.append(vector('ellipse',{cx:50,cy:53,rx:r,ry:r*.78,fill:'none',stroke:'#345849','stroke-opacity':'.54','stroke-width':'.7','stroke-dasharray':'2 5'}));
 q.append(vector('line',{x1:50,y1:13,x2:50,y2:93,stroke:'#375645','stroke-opacity':'.55','stroke-width':'.8'}));
 q.append(vector('line',{x1:6,y1:53,x2:94,y2:53,stroke:'#375645','stroke-opacity':'.55','stroke-width':'.8'}));
 const edges=new Set();
 for(const i of allowed){
  const a=coords[i];
  const near=allowed.filter(j=>j!==i).map(j=>[j,Math.hypot(a.x-coords[j].x,a.y-coords[j].y)]).sort((x,y)=>x[1]-y[1]).slice(0,2);
  for(const [j,d] of near){
   const key=i<j?i+':'+j:j+':'+i;if(edges.has(key)||d>32)continue;edges.add(key);
   const b=coords[j],chosen=i===selected||j===selected;
   q.append(vector('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:chosen?'#b3ebbc':'#6a9c7e','stroke-width':chosen?1.2:.8,'stroke-opacity':chosen?.54:.31}));
  }
 }
 wires.replaceChildren(q);
}
function pick(i,focus=false){
 selected=allowed.includes(i)?i:(allowed[0]??-1);
 for(let j=0;j<nodes.length;j++){
  const yes=j===selected;nodes[j].tabIndex=yes?0:-1;nodes[j].setAttribute('aria-pressed',String(yes));
 }
 const x=films[selected], p=$('mapPoster');
 $('mapFile').textContent=x?'FILE / '+x.id.slice(-2):'NO MATCHES';
 $('mapTitle').textContent=x?x.title:'No films match';
 const duration=x?Math.floor(x.duration/60)+':'+String(x.duration%60).padStart(2,'0'):'';
 $('mapSpecs').textContent=x?duration+'  /  '+x.format+'  /  '+x.category:'Try a different title, category, or orientation.';
 if(x&&p.getAttribute('src')!==x.poster)p.src=x.poster;
 if(!x)p.removeAttribute('src');
 p.hidden=!x;mapPlay.disabled=!x;
 drawMap();
 if(focus&&x)nodes[selected].focus({preventScroll:true});
}
function mount(){
 if(nodes.length||!films.length)return;
 const out=document.createDocumentFragment();
 for(let i=0;i<films.length;i++){
  const x=films[i], c=coords[i],b=document.createElement('button'); b.type='button';
  b.className='mapPoint '+c.type;b.dataset.filmIndex=i;b.style.left=c.x+'%';b.style.top=c.y+'%';b.tabIndex=-1;
  b.setAttribute('aria-label',x.title+', '+x.format);b.title=x.title;b.setAttribute('aria-pressed','false');
  b.addEventListener('click',()=>pick(i,true));nodes.push(b);out.append(b);
 }
 points.append(out);
}
function refresh(){
 if(!mapShown)return;
 const list=[...wall.querySelectorAll('.card')].map(b=>Number(b.dataset.index));allowed=list;const set=new Set(list);
 nodes.forEach((b,i)=>b.hidden=!set.has(i));pick(selected);
}
function mode(wantMap){
 mapShown=wantMap;
 if(wantMap)mount();
 wall.hidden=wantMap;map.hidden=!wantMap;
 wallButton.setAttribute('aria-pressed',String(!wantMap));mapButton.setAttribute('aria-pressed',String(wantMap));
 if(wantMap){
  const active=wall.querySelector('[aria-current=true]');
  if(active)selected=Number(active.dataset.index);
  refresh();
 }
}
if(films.length&&controls){
 controls.hidden=false;
 wallButton.addEventListener('click',()=>mode(false));mapButton.addEventListener('click',()=>mode(true));
 jump.addEventListener('click',()=>mode(true));
 filter.addEventListener('input',refresh);shape.addEventListener('change',refresh);$('category').addEventListener('change',refresh);
 points.addEventListener('keydown',e=>{
  const start=Number(e.target.dataset.filmIndex);
  if(!Number.isInteger(start))return;
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(e.key==='Home'||e.key==='End'){e.preventDefault();pick(e.key==='Home'?allowed[0]:allowed.at(-1),true);return;}
  if(!directions[e.key])return;e.preventDefault();const [dx,dy]=directions[e.key],a=coords[start];
  let best=-1,bestRank=Infinity;
  for(const i of allowed){
   if(i===start)continue;const b=coords[i],x=b.x-a.x,y=b.y-a.y,forward=x*dx+y*dy;
   if(forward<=0)continue;
   const score=Math.hypot(x,y)+2*Math.abs(x*dy-y*dx);
   if(score<bestRank){best=i;bestRank=score;}
  }
  if(best>=0)pick(best,true);
 });
 mapPlay.addEventListener('click',()=>{const card=wall.querySelector('[data-index="'+selected+'"]');if(card)card.click();});
}
})();
