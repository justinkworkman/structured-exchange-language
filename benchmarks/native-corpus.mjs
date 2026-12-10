import {readFileSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {getEncoding} from 'js-tiktoken';
import {parse,stringify,parseNativeScalar,canonicalize} from '../dist/index.js';
const root=process.argv[2]??'corpus';
const mappings={
 'finance/transactions':{amountCents:'int'},
 'finance/invoices':{totalCents:'int',paidCents:'int'},
 'infrastructure/disk-capacity':{totalGB:'int',freeGB:'int'},
 'ecommerce/orders':{quantity:'int',unitCents:'int'},
 'itsm/changes':{window:'timestamp'},
 'itsm/sla-status':{targetMinutes:'int',elapsedMinutes:'int'},
 'infrastructure/server-inventory':{cpu:'int',ramGB:'int'}
};
const encs=Object.fromEntries(['cl100k_base','o200k_base'].map(k=>[k,getEncoding(k)]));
function lift(v,map){if(Array.isArray(v))return v.map(x=>lift(x,map));if(v!==null&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,map[k]?(assert.ok(map[k]==='int'?Number.isSafeInteger(x):typeof x==='string'),parseNativeScalar(map[k],String(x))):lift(x,map)]));return v;}
function time(fn){for(let i=0;i<3;i++)fn();const samples=[];for(let i=0;i<5;i++){const start=performance.now();fn();samples.push(performance.now()-start);}return samples.sort((a,b)=>a-b)[2];}
const results=[];
const limits={maxNodes:3000000,maxInputBytes:67108864,maxOutputBytes:67108864};
const decodeSxl=s=>parse(s,{limits});
const encodeSxl=(v,structural=true)=>stringify(v,{limits,structural});
for(const [domain,map] of Object.entries(mappings)){
 const source=JSON.parse(readFileSync(root+'/examples/'+domain+'/source.json','utf8'));
 const records=Array.isArray(source)?source:[source];
 for(const n of [10,100,1000,10000,100000]){
  const ordinary=Array.from({length:n},(_,i)=>records[i%records.length]);
  const native=ordinary.map(v=>lift(v,map));
  const variants=[['json',JSON.stringify(ordinary),JSON.parse,()=>JSON.stringify(ordinary)],['core',encodeSxl(ordinary),decodeSxl,()=>encodeSxl(ordinary)],['native-inline',encodeSxl(native,false),decodeSxl,()=>encodeSxl(native,false)],['native-structural',encodeSxl(native),decodeSxl,()=>encodeSxl(native)]];
  for(const [variant,wire,decode,encode] of variants){
   assert.deepEqual(decode(wire),variant.startsWith('native')?native:ordinary);
   const row={domain,n,variant,bytes:Buffer.byteLength(wire),parseMs:time(()=>decode(wire)),stringifyMs:time(encode)};
   if(n<=1000)for(const [k,e] of Object.entries(encs))row[k]=e.encode(wire).length;
   results.push(row);console.log(JSON.stringify(row));
  }
  assert.equal(canonicalize(decodeSxl(variants[2][1]),{profile:'sxl-core-0.3-canonical-1',limits}),canonicalize(decodeSxl(variants[3][1]),{profile:'sxl-core-0.3-canonical-1',limits}));
 }
}
writeFileSync('native-corpus-report.json',JSON.stringify({corpusRevision:'f345917bc0b71a586ab749db5a22132da45f647f',node:process.version,platform:process.platform,limits,mappings,method:'Repeated unchanged corpus records; explicit integer and timestamp promotion; raised benchmark-only node and byte budgets; median of five after three warmups; JSON baseline does not preserve native identity',results},null,2)+'\n');
