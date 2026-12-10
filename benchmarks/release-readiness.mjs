import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const publishedRoot=resolve('published/node_modules/@sxl-lang/core');
const manifest=JSON.parse(readFileSync(resolve(publishedRoot,'package.json'),'utf8'));
assert.equal(manifest.name,'@sxl-lang/core');
assert.equal(manifest.version,'0.4.0');
const old=await import(pathToFileURL(resolve(publishedRoot,'dist/index.js')).href);
const current=await import('../dist/index.js');
const limits={maxNodes:3000000,maxInputBytes:67108864,maxOutputBytes:67108864};
const domains=['finance/transactions','finance/invoices','infrastructure/disk-capacity','ecommerce/orders','itsm/changes','itsm/sla-status','infrastructure/server-inventory'];
const rows=[];
function measure(fn){global.gc();const before=process.memoryUsage();const start=performance.now();const result=fn();const ms=performance.now()-start;const after=process.memoryUsage();return {result,ms,heapDelta:after.heapUsed-before.heapUsed,rssDelta:after.rss-before.rss};}
for(const domain of domains){
 const source=JSON.parse(readFileSync('corpus/examples/'+domain+'/source.json','utf8'));const records=Array.isArray(source)?source:[source];
 for(const n of [1000,10000,100000]){
  const value=Array.from({length:n},(_,i)=>records[i%records.length]);
  const wire=old.stringify(value,{limits});assert.equal(current.stringify(value,{limits}),wire);
  assert.deepEqual(old.parse(wire,{limits}),value);assert.deepEqual(current.parse(wire,{limits}),value);
  for(const operation of ['parse','stringify','canonicalize','stringify-no-structural']){
   const fns=[old,current].map(s=>operation==='parse'?()=>s.parse(wire,{limits}):()=>operation==='stringify-no-structural'?s.stringify(value,{limits,structural:false}):s[operation](value,{limits}));
   assert.deepEqual(fns[0](),fns[1]());
   for(const fn of fns)for(let i=0;i<3;i++)fn();
   const samples=[[],[]];
   for(let r=0;r<6;r++)for(let j=0;j<2;j++){const i=(r+j)%2;const {result,...metrics}=measure(fns[i]);samples[i].push(metrics);}
   const row={domain,n,operation,published:samples[0],candidate:samples[1]};rows.push(row);console.log(JSON.stringify(row));
  }
 }
}
const adversarial=[];
for(const n of [128,1024,4096,16384,65536,262144]){
 for(const [kind,wire,valid] of [['integer','@int('+'9'.repeat(n)+')',n<=4096],['decimal','@decimal(0.'+'9'.repeat(n)+')',n<4096],['malformed','@int('+'9'.repeat(n)+'x)',false],['timestamp','@timestamp("2024-01-01T00:00:00.'+'9'.repeat(n)+'Z")',false]]){
  const m=measure(()=>{try{return {accepted:true,value:current.parse(wire)}}catch(e){return {accepted:false,error:e.name,limit:e.limit}}});
  assert.equal(m.result.accepted,valid);const {value,...outcome}=m.result;const {result,...metrics}=m;const row={kind,n,...outcome,...metrics};adversarial.push(row);console.log(JSON.stringify(row));
 }
}
writeFileSync('release-readiness.json',JSON.stringify({node:process.version,limits,rows,adversarial,method:'Six alternating samples with explicit GC before each; heap/RSS deltas are immediate process snapshots, not peak or retained memory.'},null,2));
