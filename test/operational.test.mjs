import test from "node:test";
import assert from "node:assert/strict";
import {generate,investigate} from "../benchmarks/operational/dataset.mjs";
test("operational fixture reproducibility and references",()=>{
 const d=generate(42,10);
 assert.deepEqual(d,generate(42,10));
 assert.notDeepEqual(d,generate(43,10));
 assert.equal(Object.values(d).reduce((n,a)=>n+a.length,0),15700);
 const ids=new Set(d.servers.map(s=>s.id));
 for(const k of ["applications","incidents","changes","events"])for(const r of d[k])assert.ok(ids.has(r.serverId));
 const apps=new Set(d.applications.map(a=>a.id)),services=new Set(d.services.map(s=>s.id));
 for(const r of d.dependencies){assert.ok(apps.has(r.applicationId));assert.ok(services.has(r.serviceId));}
 assert.throws(()=>generate(-1));assert.throws(()=>generate(42,100));
});
test("investigation agrees with independent nested join",()=>{
 const d=generate();
 for(const s of d.servers){
 const expected=d.services.filter(v=>d.dependencies.some(x=>x.serviceId===v.id&&d.applications.some(a=>a.id===x.applicationId&&a.serverId===s.id))).map(v=>v.id).sort();
 assert.deepEqual(investigate(d,s.id).services,expected);
 }
 assert.deepEqual(investigate(d,"missing"),{services:[],incidents:[]});
});
