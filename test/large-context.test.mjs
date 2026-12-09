import {test} from "node:test";
import assert from "node:assert/strict";
import {dataset,prompt,buildSuite,scoreResponse} from "../benchmarks/large-context.mjs";
test("deterministic records and equivalent answers",()=>{
 assert.deepEqual(dataset("tickets",20),dataset("tickets",20));
 const p=prompt("tickets",20,"json");
 for(const f of ["sxl","toon"])assert.deepEqual(prompt("tickets",20,f).expected,p.expected);
 assert.equal(scoreResponse(p,JSON.stringify(p.expected)).exact,true);
 assert.equal(scoreResponse(p,"invalid").syntax,false);
 assert.equal(scoreResponse(p,"{}").exact,false);
});
test("capacity and equal-information budgets",()=>{
 const s=buildSuite({limits:[4096],selected:["tickets"]});
 assert.equal(s.trials.length,6);
 assert.ok(s.trials.every(t=>t.tokens<=t.budget));
 assert.equal(new Set(s.trials.filter(t=>t.mode==="equal").map(t=>t.n)).size,1);
});
