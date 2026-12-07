const labels={melancholic:'Sad',motivational:'Motivating',uneasy:'Unsettling',surreal:'Weird',occult:'Occult imagery',energetic:'High energy'};
export const mood=x=>labels[String(x).toLowerCase()]||String(x);
export const root=new URL('../',import.meta.url);
export function registry(value){
 if(!Array.isArray(value)||!value.length)throw Error('No film batches found.');
 const used=new Set(),paths=new Set();
 return value.map(x=>{
  if(!Number.isSafeInteger(x.number)||x.number<1||used.has(x.number)||typeof x.title!=='string'||!x.title.trim()||typeof x.path!=='string'||!/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/.test(x.path)||paths.has(x.path))throw Error('A film batch is not registered correctly.');
  used.add(x.number);paths.add(x.path);return {...x,base:new URL(x.path,root)};
 }).sort((a,b)=>a.number-b.number);
}
function local(value,base){
 if(typeof value!=='string'||!value)throw Error('Missing film media.');
 const q=new URL(value,base);if(q.origin!==root.origin||!['http:','https:','file:'].includes(q.protocol))throw Error('Unexpected film media origin.');
 return q.href;
}
export function rows(batch,items){
 if(!Array.isArray(items))throw Error('No catalog for batch '+batch.number);
 const used=new Set();
 return items.map((r,i)=>{
  if(typeof r.id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)||used.has(r.id)||typeof r.title!=='string'||!r.title.trim()||typeof r.description!=='string'||!r.description.trim()||!Array.isArray(r.moods)||!r.moods.length||!r.moods.every(m=>typeof m==='string'&&m.trim())||!Number.isFinite(r.duration)||r.duration<=0||!['Portrait','Landscape','Square'].includes(r.format))throw Error('Invalid film metadata in batch '+batch.number+', entry '+(i+1));
  used.add(r.id);
  const link=new URL(batch.base);link.searchParams.set('film',r.id);link.hash='screening';
  return {...r,id:r.id,key:batch.number+'-'+r.id,moods:[...new Set(r.moods.map(mood))],category:r.category||'Original films',batch,index:i,link:link.href,src:local(r.src,batch.base),poster:local(r.poster,batch.base)};
 });
}
export async function getJSON(url){
 const response=await fetch(url,{credentials:'same-origin',cache:'no-cache'});
 if(!response.ok)throw Error('The catalog is temporarily unavailable.');
 return await response.json();
}
export const getBatches=async()=>registry(await getJSON(new URL('batches.json',root)));
const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const tie=(a,b)=>a.batch.number-b.batch.number||a.index-b.index||collator.compare(a.key,b.key);
export function visible(data,{search='',batch='',mood:tag='',format='',category='',sort='latest'}={}){
 const words=search.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const list=data.filter(x=>(!batch||String(x.batch.number)===batch)&&(!tag||x.moods.includes(tag))&&(!format||x.format===format)&&(!category||x.category===category)&&words.every(w=>[x.title,x.description,x.batch.title,x.category,x.format,...x.moods].join(' ').toLowerCase().includes(w)));
 const cmp={latest:(a,b)=>b.batch.number-a.batch.number||a.index-b.index,earliest:tie,az:(a,b)=>collator.compare(a.title,b.title),za:(a,b)=>collator.compare(b.title,a.title),short:(a,b)=>a.duration-b.duration,long:(a,b)=>b.duration-a.duration};
 return list.sort((a,b)=>(cmp[sort]||cmp.latest)(a,b)||tie(a,b));
}
export function batchNav(nav,batches,current=0){
 const wrap=document.createDocumentFragment();
 function link(url,label,text,match=false){
  const a=document.createElement('a');a.href=url;if(match)a.setAttribute('aria-current','page');
  const small=document.createElement('small'),n=document.createElement('span');small.textContent=label;n.textContent=text;a.append(small,n);return a;
 }
 const all=link(new URL('films/',root),'Complete index','All Films',current===0);all.className='all-films-link';wrap.append(all);
 for(const b of batches)wrap.append(link(b.base,'Batch '+b.number,b.title,b.number===current));
 nav.replaceChildren(wrap);
}
