import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {registry,rows,visible} from '../films/registry.mjs';
const home=new URL('../',import.meta.url);
const json=async p=>JSON.parse(await fs.readFile(new URL(p,home),'utf8'));
const spec=registry(await json('batches.json'));
let every=[];
for(const b of spec){
 const raw=await json(b.path+'catalog.json');const a=rows(b,raw);assert.ok(a.length,'Batch must contain films');
 assert.ok(raw.every(x=>x.category?.trim()&&x.moods?.length>=2&&x.description?.trim()));
 assert.equal(new Set(a.map(x=>x.description)).size,a.length,'Descriptions must differ within each batch');
 const html=await fs.readFile(new URL(b.path+'index.html',home),'utf8');
 assert.match(html,/class="all-films-link"/);assert.match(html,/batch-nav\.mjs/);
 every.push(...a);
}
assert.equal(new Set(every.map(x=>x.key)).size,every.length);
const alpha=visible(every,{sort:'az'}),byDuration=visible(every,{sort:'short'}),latest=visible(every,{sort:'latest'});
assert.equal(alpha.length,every.length);assert.deepEqual(new Set(alpha.map(x=>x.key)),new Set(every.map(x=>x.key)));
assert.ok(byDuration.every((f,i)=>!i||f.duration>=byDuration[i-1].duration));
assert.ok(latest.every((f,i)=>!i||f.batch.number<=latest[i-1].batch.number));
const pick=every.find(f=>f.moods.includes('Sad'))||every[0];
assert.ok(visible(every,{batch:String(pick.batch.number),mood:pick.moods[0],format:pick.format,category:pick.category,search:pick.title.split(' ')[0]}).includes(pick));
assert.ok(every.every(f=>f.batch.number&&f.description.length>=25&&f.moods.length));
assert.equal(visible(every.concat(rows(registry([{number:999,title:'Next Cut',path:'next-cut/'}])[0],[{id:'next-01',title:'A future film',description:'An example for checking that future film catalogs appear without changing the index.',moods:['Quiet','Reflective'],category:'Quiet stories',format:'Landscape',duration:59,src:'cut.mp4',poster:'cut.webp'}])),{batch:'999'}).length,1);
assert.throws(()=>rows(spec[0],[{...every[0],description:''}]),/Invalid/);
console.log('Validated '+every.length+' films across '+spec.length+' batches; search, sorts, filters, and future batch registration passed.');
