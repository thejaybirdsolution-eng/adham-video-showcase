import {getBatches,batchNav} from './films/registry.mjs';
for(const nav of document.querySelectorAll('.batch-nav[data-batch]'))getBatches().then(b=>batchNav(nav,b,Number(nav.dataset.batch))).catch(()=>{});
