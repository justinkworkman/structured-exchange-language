import {test} from "node:test";
import assert from "node:assert/strict";
import {buildTrials,score,evaluate} from "../benchmarks/llm.mjs";
import {stringify} from "../dist/index.js";
import {encode} from "@toon-format/toon";
test("balanced deterministic evaluation corpus",()=>{
 const t=buildTrials();assert.equal(t.length,33);assert.deepEqual(t,buildTrials());assert.equal(new Set(t.map(x=>x.id)).size,t.length);
 for(const c of t){
  const output=c.kind==="comprehension"||c.format==="json"?JSON.stringify(c.expected):c.format==="sxl"?stringify(c.expected):encode(c.expected);
  assert.deepEqual(score(c,output),{syntax:true,exact:true},c.id);
 }
});
test("strict scoring rejects wrong answers and duplicate responses",()=>{
 const t=buildTrials();assert.deepEqual(score(t[0],"null"),{syntax:true,exact:false});assert.deepEqual(score(t[0],"not JSON"),{syntax:false,exact:false});
 const r={id:t[0].id,repeat:0,output:"null"};assert.throws(()=>evaluate(t,[r,r]));assert.throws(()=>evaluate(t,[{...r,id:"unknown"}]));
});

test("transport errors are not model accuracy failures",()=>{
 const t=buildTrials()[0];
 const [r]=evaluate([t],[{id:t.id,repeat:0,output:"",transportError:"timeout"}]);
 assert.equal(r.status,"transport-error");assert.equal(r.exact,null);assert.equal(r.syntax,null);
});
