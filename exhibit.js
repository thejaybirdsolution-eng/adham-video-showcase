'use strict';
(()=>{
const $=s=>document.getElementById(s);
const films=Array.isArray(window.ARCHIVE)?window.ARCHIVE:[];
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
 $('mapSpecs').textContent=x?duration+'  /  '+x.format:'Try a different title or orientation.';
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
 filter.addEventListener('input',refresh);shape.addEventListener('change',refresh);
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
/* The cover is a small, procedural light sculpture. It does not play any film. */
const canvas=$('signalCanvas'),toggle=$('motionToggle'),label=$('motionText');
if(!canvas||!toggle)return;
const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
let visible=true,raf=0,last=0,art=0,w=0,h=0,scale=1,px=0,py=0,aimX=0,aimY=0;
let saved='';try{saved=localStorage.getItem('moving-archive-motion')||'';}catch{}
let animate=saved?saved==='on':!motion.matches;
let seed=4928393;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const dust=Array.from({length:135},()=>[rnd(),rnd(),rnd()*.78+.22,rnd()*Math.PI*2]);
const paths=Array.from({length:40},(_,i)=>({i,tilt:(i%21-10)*.064,phi:i*.151,r:.75+.24*Math.sin(i*.21),weight:i%8===0?1.1:.57}));
const TAU=Math.PI*2;
function project(u,path,t,cx,cy,R){
 const o=u+t*.16+path.phi*.82;
 const k=1+.115*Math.sin(3*o-path.i*.155)+.057*Math.sin(o*7+t*.86+path.i*.09);
 const a=path.tilt+.21*Math.sin(path.phi+t*.37);
 const r=R*path.r*k;
 const x=Math.cos(o)*r,y=Math.sin(o)*r;
 const z=y*Math.sin(a)+R*.19*Math.sin(o*2+path.phi+t*.48);
 const y3=y*Math.cos(a)*.59+R*.18*Math.cos(o*1.91+path.phi)*Math.cos(path.phi+t*.3);
 const yaw= -.21+.2*px+.09*Math.sin(t*.58), pitch=.11*py;
 const xr=x*Math.cos(yaw)-z*Math.sin(yaw), zr=x*Math.sin(yaw)+z*Math.cos(yaw);
 const perspective=(1+zr/(R*4.6));
 return [cx+xr*perspective,cy+(y3+z*pitch)*perspective,zr/R];
}
function paint(t){
 if(!w||!h)return;
 const cx=w*.51,cy=h*.48,R=Math.min(w*.41,h*.47);
 ctx.clearRect(0,0,w,h);px+=(aimX-px)*.064;py+=(aimY-py)*.064;
 const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,R*1.39);
 halo.addColorStop(0,'rgba(157,233,183,.17)');halo.addColorStop(.27,'rgba(37,91,66,.20)');halo.addColorStop(.66,'rgba(29,76,53,.19)');halo.addColorStop(1,'rgba(13,23,18,0)');
 ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
 ctx.lineWidth=.7;
 ctx.beginPath();for(let x=w*.04;x<w*.97;x+=23){ctx.moveTo(x,h*.14);ctx.lineTo(x,h*.89);}
 for(let y=h*.14;y<h*.89;y+=23){ctx.moveTo(w*.04,y);ctx.lineTo(w*.97,y);}
 ctx.strokeStyle='rgba(115,178,139,.083)';ctx.stroke();
 ctx.beginPath();ctx.moveTo(w*.055,cy);ctx.lineTo(w*.95,cy);ctx.moveTo(cx,h*.105);ctx.lineTo(cx,h*.88);
 ctx.strokeStyle='rgba(161,228,178,.20)';ctx.setLineDash([2,6]);ctx.stroke();ctx.setLineDash([]);
 for(const [x,y,r,ph] of dust){
  const xx=x*w, yy=y*h;
  ctx.fillStyle='rgba(182,240,201,'+(.12+r*(.14+.09*Math.sin(t*1.3+ph)))+')';
  ctx.fillRect(xx,yy,1+r*.58,1+r*.58);
 }
 for(const p of paths){
  ctx.beginPath();
  for(let j=0;j<=94;j++){const k=project(j/94*TAU*.997,p,t,cx,cy,R); if(j)ctx.lineTo(k[0],k[1]);else ctx.moveTo(k[0],k[1]);}
  const f=.18+.25*(1+Math.sin(t*.53+p.phi))/2;
  ctx.strokeStyle=p.i%9===0?'rgba(242,206,152,'+(f+.15)+')':'rgba(141,242,179,'+f+')';
  ctx.lineWidth=p.weight;ctx.stroke();
  if(p.i%3===0){
   const k=project(t*.39+p.phi*2.11,p,t,cx,cy,R);
   const lit=p.i%9===0, rr=lit?2.0:1.25;
   ctx.beginPath();ctx.arc(k[0],k[1],rr,0,TAU);ctx.fillStyle=lit?'#f2ce9a':'#b5f1c2';ctx.fill();
   if(lit){ctx.beginPath();ctx.arc(k[0],k[1],6.5,0,TAU);ctx.strokeStyle='rgba(246,199,135,.39)';ctx.lineWidth=.7;ctx.stroke();}
  }
 }
 const core=ctx.createRadialGradient(cx,cy,1,cx,cy,R*.17);
 core.addColorStop(0,'rgba(255,238,188,.80)');core.addColorStop(.16,'rgba(195,242,176,.32)');core.addColorStop(1,'rgba(138,219,171,0)');
 ctx.fillStyle=core;ctx.fillRect(cx-R*.17,cy-R*.17,R*.34,R*.34);
 ctx.beginPath();ctx.arc(cx,cy,2.05,0,TAU);ctx.fillStyle='#fff1c6';ctx.fill();
 for(let i=0;i<3;i++){
  ctx.beginPath();ctx.ellipse(cx,cy,R*(.15+i*.175),R*(.09+i*.1),-.10,0,TAU);
  ctx.strokeStyle='rgba(166,230,180,.28)';ctx.lineWidth=.6;ctx.setLineDash(i===1?[3,5]:[]);ctx.stroke();
 }ctx.setLineDash([]);
 canvas.classList.add('ready');
}
function resize(){
 const r=canvas.getBoundingClientRect();w=r.width;h=r.height;if(!w||!h)return;
 scale=Math.min(devicePixelRatio||1,1.65);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 ctx.setTransform(scale,0,0,scale,0,0);paint(art);
}
function ticking(now){
 raf=0;if(!(animate&&visible&&!document.hidden))return;
 if(!last||now-last>=30){art+=last?Math.min(now-last,70)*.001:0;last=now;paint(art);}
 raf=requestAnimationFrame(ticking);
}
function loop(){
 if(animate&&visible&&!document.hidden){if(!raf){last=0;raf=requestAnimationFrame(ticking);}}
 else if(raf){cancelAnimationFrame(raf);raf=0;last=0;}
}
function modeLabel(){
 toggle.setAttribute('aria-pressed',String(!animate));label.textContent=animate?'Pause artwork':'Resume artwork';
}
canvas.addEventListener('pointermove',e=>{
 if(!animate||e.pointerType==='touch')return;
 const b=canvas.getBoundingClientRect();aimX=2*(e.clientX-b.left)/b.width-1;aimY=2*(e.clientY-b.top)/b.height-1;
});
canvas.addEventListener('pointerleave',()=>{aimX=0;aimY=0;});
toggle.hidden=false;modeLabel();
toggle.addEventListener('click',()=>{animate=!animate;modeLabel();try{localStorage.setItem('moving-archive-motion',animate?'on':'paused');}catch{}loop();});
motion.addEventListener('change',e=>{if(e.matches){animate=false;modeLabel();loop();}});
document.addEventListener('visibilitychange',loop);
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
if(typeof IntersectionObserver==='function')new IntersectionObserver(e=>{visible=e[0].isIntersecting;loop();},{threshold:.05}).observe(canvas);
resize();loop();
})();
