import {test} from "node:test";
import assert from "node:assert/strict";
import {profileConfig,profileReport,diagnostic,profiles} from "../benchmarks/instruction-profiles.mjs";
import {config} from "../benchmarks/promptfoo-pilot.mjs";
import {buildTrials,score} from "../benchmarks/llm.mjs";
test("profiles preserve tasks and minimal messages",()=>{
 const base=config("vendor/model");
 for(const p of profiles){
  const c=profileConfig("vendor/model",p);
  assert.equal(c.tests.length,33);
  assert.deepEqual(c.providers,base.providers);
  assert.deepEqual(c.evaluateOptions,base.evaluateOptions);
  for(let i=0;i<33;i++){
   assert.equal(c.tests[i].vars.trialId,base.tests[i].vars.trialId);
   const a=JSON.parse(c.tests[i].vars.messages),b=JSON.parse(base.tests[i].vars.messages);
   assert.deepEqual(a[1],b[1]);
   if(p==="minimal")assert.deepEqual(a,b);
  }
 }
 assert.throws(()=>profileConfig("vendor/model","unknown"));
});
test("only a whole fenced document is unwrapped",()=>{
 const t=buildTrials().find(t=>t.id==="lookup-5/sxl"),s=JSON.stringify(t.expected),f="```json\n"+s+"\n```";
 assert.equal(score(t,f).exact,false);
 assert.deepEqual(diagnostic(t,f),{wrapperRemoved:true,contentSyntax:true,contentExact:true});
 assert.equal(diagnostic(t,"Here:\n"+f).contentExact,false);
 assert.equal(diagnostic(t,"```json\n{}\n```").contentExact,false);
 const c=profileConfig("vendor/model","examples"),v=c.tests.find(x=>x.vars.trialId===t.id).vars;
 const raw={results:{results:[{vars:v,prompt:{raw:v.messages},response:{output:f}}]}};
 const r=profileReport(raw,"vendor/model","examples");
 assert.equal(r.rows[0].exact,false);assert.equal(r.rows[0].contentExact,true);
 assert.throws(()=>profileReport(raw,"vendor/model","minimal"));
});

test("task-aware guides separate input and output and preserve legacy profiles",()=>{
 for(const p of ["task-aware","task-aware-examples","exchange"]){
  const c=profileConfig("vendor/model",p);
  for(const t of buildTrials()){
   const row=c.tests.find(x=>x.vars.trialId===t.id);
   const system=JSON.parse(row.vars.messages)[0].content;
   if(t.kind==="comprehension")assert.match(system,/Return only standard JSON, not the input representation/);
   else assert.ok(system.includes("Generate only a valid "+t.format.toUpperCase()+" document"));
   if(t.format==="sxl"&&t.kind==="comprehension"&&p==="task-aware")assert.ok(!system.includes("@table"));
   if(t.format==="sxl"&&t.kind==="generation")assert.ok(system.includes("@table(id,name,active)"));
  }
 }
 const c=profileConfig("vendor/model","task-aware"),v=c.tests.find(x=>x.vars.trialId==="lookup-5/sxl").vars;
 const t=buildTrials().find(t=>t.id===v.trialId);
 const r=profileReport({results:{results:[{vars:v,prompt:{raw:v.messages},response:{output:JSON.stringify(t.expected),tokenUsage:{prompt:10,completion:5,completionDetails:{reasoning:2}},cost:0}}]}},"vendor/model","task-aware");
 const [read,write]=r.summary.find(s=>s.format==="sxl").byKind;
 assert.equal(read.expected,7);assert.equal(read.exact,1);assert.equal(read.reasoning,2);
 assert.equal(write.expected,4);assert.equal(write.completed,0);assert.equal(write.input,null);
});
