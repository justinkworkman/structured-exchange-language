import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const d=JSON.parse(readFileSync(new URL("../benchmarks/results/multimodel-2026-12-09.json",import.meta.url)));
test("published multi-model aggregate is internally consistent",()=>{
 assert.equal(d.rows.length,9);
 assert.equal(new Set(d.rows.map(r=>r.slice(0,2).join("/"))).size,9);
 assert.equal(d.rows.reduce((s,r)=>s+r[2],0),891);
 assert.ok(Math.abs(d.rows.reduce((s,r)=>s+r[7],0)-d.reportedCost)<1e-9);
 for(const r of d.rows){assert.equal(r[2],99);assert.ok(r[3]<=r[4]&&r[4]<=r[2]);assert.ok(r[5]>0&&r[6]>0);}
 for(const [f,exact,content,total] of [["json",233,284,281509],["sxl",242,281,247106],["toon",196,238,275929]]){
  const rows=d.rows.filter(r=>r[1]===f);
  assert.equal(rows.reduce((s,r)=>s+r[3],0),exact);
  assert.equal(rows.reduce((s,r)=>s+r[4],0),content);
  assert.equal(rows.reduce((s,r)=>s+r[5]+r[6],0),total);
 }
});
