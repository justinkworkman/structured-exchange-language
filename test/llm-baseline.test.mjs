import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {buildTrials,score} from "../benchmarks/llm.mjs";
const baseline=JSON.parse(readFileSync(new URL("../benchmarks/results/nemotron-ultra-2026-12-08.json",import.meta.url),"utf8"));
test("Nemotron historical baseline has complete matched coverage and documented totals",()=>{
 const trials=buildTrials();
 assert.equal(createHash("sha256").update(JSON.stringify(trials)).digest("hex"),baseline.suiteHash);
 assert.deepEqual(baseline.rows.map(r=>r[0]).sort(),trials.map(t=>t.id).sort());
 for(const r of baseline.rows){
  assert.equal(r.length,7);
  assert.equal(typeof r[1],"boolean");assert.equal(typeof r[2],"boolean");
  assert.ok(!r[2]||r[1]);
  assert.ok(r.slice(3,6).every(x=>Number.isSafeInteger(x)&&x>=0));
  assert.ok(r[5]<=r[4]);assert.ok(Number.isFinite(r[6])&&r[6]>=0);
 }
 for(const [format,expected] of Object.entries({json:[11,11,5777,6805,3321,7.92,215.1],sxl:[11,11,4163,7963,6456,14.05,185.6],toon:[10,10,4272,8834,7098,9.76,216.2]})){
  const rows=baseline.rows.filter(r=>r[0].endsWith("/"+format));
  const sum=i=>rows.reduce((a,r)=>a+Number(r[i]),0);
  const times=rows.map(r=>r[6]).sort((a,b)=>a-b);
  assert.deepEqual([sum(1),sum(2),sum(3),sum(4),sum(5),Number((times[5]/1000).toFixed(2)),Number((sum(6)/1000).toFixed(1))],expected);
 }
 assert.equal(baseline.reportedCost,0);
});
test("archived TOON failure remains a strict syntax failure",()=>{
 const trial=buildTrials().find(t=>t.id==="nested-write/toon");
 assert.deepEqual(score(trial,baseline.failedOutput),{syntax:false,exact:false});
});
