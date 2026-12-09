import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const d=JSON.parse(readFileSync(new URL("../benchmarks/results/context-pilot-2026-12-09.json",import.meta.url),"utf8"));
test("retained context pilot aggregate is internally consistent",()=>{
 assert.equal(d.groups.length,12);
 assert.equal(new Set(d.groups.map(r=>r.slice(0,3).join("/"))).size,12);
 assert.equal(d.groups.reduce((s,r)=>s+r[3],0),36);
 assert.ok(Math.abs(d.groups.reduce((s,r)=>s+r[7],0)-.41622535)<1e-10);
 for(const r of d.groups)assert.ok(r[4]<=r[5]&&r[5]<=r[3]);
 for(const [f,strict,content] of [["json",2,8],["sxl",4,8],["toon",3,7]]){
 const rows=d.groups.filter(r=>r[2]===f);
 assert.equal(rows.reduce((s,r)=>s+r[4],0),strict);
 assert.equal(rows.reduce((s,r)=>s+r[5],0),content);
 }
});
