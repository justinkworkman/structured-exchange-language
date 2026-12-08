import {test} from "node:test";
import assert from "node:assert/strict";
import {config,report} from "../benchmarks/promptfoo-pilot.mjs";
import {buildTrials} from "../benchmarks/llm.mjs";
test("Promptfoo config preserves all original chat messages",()=>{
 const c=config("vendor/model");
 assert.equal(c.tests.length,33);
 for(const t of buildTrials()){
  const row=c.tests.find(x=>x.vars.trialId===t.id);
  assert.deepEqual(JSON.parse(row.vars.messages),[{role:"system",content:t.system},{role:"user",content:t.user}]);
 }
 assert.throws(()=>config("openrouter/auto"));
 assert.equal(c.evaluateOptions.cache,false);
});
test("Promptfoo export uses strict SXL scoring and unknown billing",()=>{
 const t=buildTrials().find(t=>t.id==="lookup-5/sxl");
 const row={vars:{trialId:t.id},response:{output:JSON.stringify(t.expected)}};
 const raw={results:{results:[row]}};
 const r=report(raw,"vendor/model");
 assert.equal(r.rows[0].exact,true);assert.equal(r.complete,false);assert.equal(r.reportedCost,null);
 assert.throws(()=>report({results:{results:[row,row]}},"vendor/model"));
 row.response.output="not JSON";assert.equal(report(raw,"vendor/model").rows[0].syntax,false);
 row.response.error="HTTP 429";assert.equal(report(raw,"vendor/model").rows[0].syntax,null);
});
