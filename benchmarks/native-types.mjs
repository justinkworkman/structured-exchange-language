import {getEncoding} from 'js-tiktoken';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parse,stringify} from '../dist/index.js';
const types=['date','timestamp','int','decimal'];
const short={date:'d',timestamp:'ts',int:'i',decimal:'n'};
const typed=(kind,payload)=>({kind,payload});
const date=i=> '2026-'+String(1+i%12).padStart(2,'0')+'-'+String(1+i%28).padStart(2,'0');
const ts=i=>date(i)+'T'+String(i%24).padStart(2,'0')+':30:00Z';
const integer=i=>(9007199254740993n+BigInt(i)*1024n).toString();
const decimal=i=>String(100+i)+'.'+String(11+i%89);
const domains={
 finance:i=>({invoice:'INV'+i,due:typed('date',date(i)),amount:typed('decimal',decimal(i)),currency:'USD'}),
 infrastructure:i=>({host:'SRV'+i,installed:typed('date',date(i)),seen:typed('timestamp',ts(i)),bytes:typed('int',integer(i)),active:true}),
 itsm:i=>({ticket:'INC'+i,opened:typed('timestamp',ts(i)),due:typed('date',date(i)),status:i%2?'Open':'Closed'}),
 inventory:i=>({sku:'SKU'+i,received:typed('date',date(i)),quantity:typed('int',integer(i)),unitCost:typed('decimal',decimal(i))}),
 events:i=>({event:'EV'+i,at:typed('timestamp',ts(i)),sequence:typed('int',integer(i)),source:'agent'})
};
const isTyped=v=>v!==null&&typeof v==='object'&&types.includes(v.kind)&&typeof v.payload==='string';
const render=(v,mode)=>{
 if(isTyped(v)){
 const {kind:k,payload:p}=v;
 if(mode==='json-string')return JSON.stringify(p);
 if(mode==='json-tagged')return JSON.stringify({type:k,value:p});
 if(mode==='full')return '@'+k+'('+(k==='date'||k==='timestamp'?JSON.stringify(p):p)+')';
 if(mode==='short')return '@'+short[k]+'('+p+')';
 if(mode==='literal')return k==='date'||k==='timestamp'?short[k]+JSON.stringify(p):p+(k==='int'?'i':'d');
 throw Error(mode);
 }
 return mode.startsWith('json')?JSON.stringify(v):stringify(v,false);
};
const records=(rows,mode,table)=>{
 const keys=Object.keys(rows[0]);
 if(table){
 const header=keys.map(k=>mode==='column'&&isTyped(rows[0][k])?k+':'+rows[0][k].kind:k).join(',');
 return '@table('+header+')[\n'+rows.map(row=>keys.map(k=>mode==='column'&&isTyped(row[k])?row[k].payload:render(row[k],mode==='column'?'full':mode)).join('|')).join('\n')+'\n]';
 }
 return '['+rows.map(row=>'{'+keys.map(k=>(mode.startsWith('json')?JSON.stringify(k):k)+':'+render(row[k],mode)).join(',')+'}').join(',')+']';
};
const encs=Object.fromEntries(['cl100k_base','o200k_base'].map(k=>[k,getEncoding(k)]));
const results=[];
function measure(domain,n,shape,variant,text,identity){
 results.push({domain,n,shape,variant,identity,bytes:Buffer.byteLength(text),...Object.fromEntries(Object.entries(encs).map(([k,e])=>[k,e.encode(text).length]))});
}
for(const [domain,make] of Object.entries(domains))for(const n of [1,5,20,100,1000]){
 const rows=Array.from({length:n},(_,i)=>make(i));
 const projected=rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,isTyped(v)?v.payload:v])));
 assert.deepEqual(JSON.parse(records(rows,'json-string',false)),projected);
 assert.deepEqual(parse(stringify(projected)),projected);
 measure(domain,n,'records','json-string',records(rows,'json-string',false),false);
 measure(domain,n,'records','json-tagged',records(rows,'json-tagged',false),true);
 measure(domain,n,'records','core-projection',stringify(projected),false);
 for(const mode of ['full','short','literal']){
 measure(domain,n,'records',mode+'-objects',records(rows,mode,false),true);
 measure(domain,n,'records',mode+'-table',records(rows,mode,true),true);
 }
 measure(domain,n,'records','typed-columns',records(rows,'column',true),true);
 // Schema-aware JSON comparator: column types declared once, rows positional.
 const keys=Object.keys(rows[0]);
 measure(domain,n,'records','json-typed-columns',JSON.stringify({columns:keys.map(k=>[k,isTyped(rows[0][k])?rows[0][k].kind:typeof rows[0][k]]),rows:projected.map(row=>keys.map(k=>row[k]))}),true);
}
for(const kind of types)for(const n of [1,5,20,100,1000]){
 const fn={date,timestamp:ts,int:integer,decimal}[kind];
 const values=Array.from({length:n},(_,i)=>typed(kind,fn(i)));
 for(const mode of ['json-string','json-tagged','full','short','literal'])measure(kind,n,'array',mode,'['+values.map(v=>render(v,mode)).join(',')+']',mode!=='json-string');
 measure(kind,n,'array','typed-array','@array('+kind+')['+values.map(v=>v.payload).join(',')+']',true);
 measure(kind,n,'array','json-typed-array',JSON.stringify({type:kind,values:values.map(v=>v.payload)}),true);
}
const summary=[];
for(const shape of ['records','array'])for(const n of [1,5,20,100,1000]){
 const group=results.filter(r=>r.shape===shape&&r.n===n);
 for(const variant of new Set(group.map(r=>r.variant))){
 const rows=group.filter(r=>r.variant===variant);
 const base=group.filter(r=>r.variant==='json-string');
 const entry={shape,n,variant,domains:rows.length};
 for(const k of ['bytes',...Object.keys(encs)]){
 entry[k]=rows.reduce((s,r)=>s+r[k],0);
 entry[k+'Reduction']=1-entry[k]/base.reduce((s,r)=>s+r[k],0);
 }
 summary.push(entry);
 }
}
assert.equal(results.length,415);
const report={method:'synthetic deterministic candidate renderings; identity indicates intended semantics, not parser-verified fidelity',tokenizer:'js-tiktoken 1.0.21',results,summary};
writeFileSync('native-types-report.json',JSON.stringify(report,null,2)+'\n');
for(const row of summary.filter(r=>r.n===100||r.n===1000))console.log(JSON.stringify(row));
