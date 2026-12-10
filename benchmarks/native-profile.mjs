import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {Session} from 'node:inspector';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
const [root='corpus',...paths]=process.argv.slice(2);
assert.equal(paths.length,3);
const labels=['baseline','pass2','candidate'];
const sdks=await Promise.all(paths.map(p=>import(pathToFileURL(resolve(p,'dist/index.js')).href)));
const maps={'finance/transactions':{amountCents:'int'},'finance/invoices':{totalCents:'int',paidCents:'int'},'infrastructure/disk-capacity':{totalGB:'int',freeGB:'int'},'ecommerce/orders':{quantity:'int',unitCents:'int'},'itsm/changes':{window:'timestamp'},'itsm/sla-status':{targetMinutes:'int',elapsedMinutes:'int'},'infrastructure/server-inventory':{cpu:'int',ramGB:'int'}};
const limits={maxNodes:3000000,maxInputBytes:67108864,maxOutputBytes:67108864};
function lift(v,map,sdk){if(Array.isArray(v))return v.map(x=>lift(x,map,sdk));if(v!==null&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,map[k]?sdk.parseNativeScalar(map[k],String(x)):lift(x,map,sdk)]));return v;}
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
mkdirSync('native-profiles',{recursive:true});
const session=new Session();session.connect();
const post=(method,params={})=>new Promise((ok,fail)=>session.post(method,params,(err,result)=>err?fail(err):ok(result)));
async function profile(name,fn){
 await post('Profiler.enable');await post('Profiler.start');
 for(let i=0;i<5;i++)fn();
 const {profile}=await post('Profiler.stop');await post('Profiler.disable');
 writeFileSync('native-profiles/'+name+'.cpuprofile',JSON.stringify(profile));
 await post('HeapProfiler.enable');await post('HeapProfiler.startSampling',{samplingInterval:32768});
 for(let i=0;i<5;i++)fn();
 const heap=await post('HeapProfiler.stopSampling');await post('HeapProfiler.disable');
 writeFileSync('native-profiles/'+name+'.heapprofile',JSON.stringify(heap.profile));
 const counts=new Map();for(const node of profile.nodes){const key=node.callFrame.functionName+' '+node.callFrame.url+':'+node.callFrame.lineNumber;counts.set(key,(counts.get(key)??0)+(node.hitCount??0));}
 const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,12);console.log(JSON.stringify({profile:name,top}));return top;
}
const results=[],profiles=[];
for(const [domain,map] of Object.entries(maps)){
 const source=JSON.parse(readFileSync(root+'/examples/'+domain+'/source.json','utf8'));const records=Array.isArray(source)?source:[source];
 for(const n of [1000,10000,100000]){
  const ordinary=Array.from({length:n},(_,i)=>records[i%records.length]);
  for(const variant of ['core','native-inline','native-structural']){
   const values=sdks.map(s=>variant==='core'?ordinary:ordinary.map(v=>lift(v,map,s)));
   const options={limits,structural:variant!=='native-inline'};
   const wires=sdks.map((s,i)=>s.stringify(values[i],options));
   assert.equal(wires[0],wires[1]);assert.equal(wires[0],wires[2]);
   for(const operation of ['parse','stringify']){
    const fns=sdks.map((s,i)=>operation==='parse'?()=>s.parse(wires[i],{limits}):()=>s.stringify(values[i],options));
    if(operation==='parse')fns.forEach((fn,i)=>assert.deepEqual(fn(),values[i]));
    for(const fn of fns)for(let i=0;i<3;i++)fn();
    const samples=sdks.map(()=>[]);
    for(let round=0;round<6;round++)for(let j=0;j<3;j++){const i=(j+round)%3;const start=performance.now();fns[i]();samples[i].push(performance.now()-start);}
    const row={domain,n,variant,operation,bytes:Buffer.byteLength(wires[0]),samples:Object.fromEntries(labels.map((l,i)=>[l,samples[i]])),medianMs:Object.fromEntries(labels.map((l,i)=>[l,median(samples[i])]))};results.push(row);console.log(JSON.stringify(row));
    if(n===10000&&variant==='native-structural'&&['finance/invoices','ecommerce/orders','itsm/changes'].includes(domain)){const name=domain.replace('/','-')+'-'+operation;profiles.push({name,top:await profile(name,fns[2])});}
   }
  }
 }
}
session.disconnect();
writeFileSync('native-profiles/report.json',JSON.stringify({node:process.version,cpu:cpus()[0]?.model,platform:process.platform,limits,labels,results,profiles,method:'Same worker, rotating order, three warmups, six timed samples; upper median; profiles separate from timings; sampled live allocations not peak memory'},null,2));
