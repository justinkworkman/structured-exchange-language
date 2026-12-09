import {test} from "node:test";
import assert from "node:assert/strict";
import {plan,aggregate} from "../benchmarks/reproducible-evaluation.mjs";
test("seeded matrix is reproducible and bounded",()=>{
 const p=plan(["a/b","c/d","e/f"],3);
 assert.equal(p.length,27);assert.deepEqual(p,plan(["a/b","c/d","e/f"],3));
 assert.equal(new Set(p.map(c=>c.model+c.profile+c.repeat)).size,27);
 assert.notDeepEqual(p,plan(["a/b","c/d","e/f"],3,43));
 assert.throws(()=>plan(["a/b"],4));assert.throws(()=>plan(["a/b","a/b"],1));
 assert.throws(()=>plan(["openrouter/auto"],1));
});
test("aggregation preserves missing cells and matches only exact pairs",()=>{
 const p=plan(["a/b"],1),c=p.find(x=>x.profile==="minimal");
 const row=(format,exact)=>({id:"lookup-5/"+format,format,kind:"comprehension",exact,usage:{prompt:10,completion:5},cost:0,latencyMs:10});
 const a=aggregate(p,{[c.id]:{complete:false,rows:[row("json",true),row("sxl",true),row("toon",false)]}});
 assert.equal(a.complete,false);
 const g=a.groups.find(x=>x.profile==="minimal"&&x.format==="sxl"&&x.kind==="all");
 assert.equal(g.expected,11);assert.equal(g.exact,1);assert.equal(g.metrics.total.mean,15);assert.equal(g.metrics.reasoning,null);
 assert.equal(a.matched.find(x=>x.profile==="minimal"&&x.other==="sxl").count,1);
 assert.equal(a.matched.find(x=>x.profile==="minimal"&&x.other==="toon").count,0);
});
