import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {run,models,price} from "../benchmarks/context-pilot.mjs";
test("checkpoint recovery skips completed requests and rejects ambiguous requests",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"context-pilot-"));
 const t={id:"a",system:"system",user:"data",expected:{labels:["a","b","c"],count:1,relatedLabel:"a"}};
 const suite={suiteHash:"test",trials:[t]};
 let posts=0;
 const request=async(url,opts)=>{
  if(url.endsWith("/models"))return {ok:true,json:async()=>({data:models.map(id=>({id,pricing:{prompt:"0.000001",completion:"0.000001"}}))})};
  posts++;const body=JSON.parse(opts.body);
  assert.equal(body.messages.length,2);
  assert.equal(body.usage.include,true);
  assert.equal(body.max_tokens,8192);
  assert.deepEqual(body.reasoning,{effort:"low"});
  assert.equal(body.messages[1].content,"data");
  return {ok:true,json:async()=>({model:body.model,choices:[{message:{content:JSON.stringify(t.expected)}}],usage:{cost:.01}})};
 };
 const args={suite,dir,execute:true,key:"fake",request,commit:"test"};
 try{
  const first=await run(args);assert.equal(first.completed,2);assert.equal(posts,2);
  const second=await run({...args,resume:true});assert.equal(second.spent,.02);assert.equal(posts,2);
  const p=join(dir,"checkpoint.json"),s=JSON.parse(readFileSync(p,"utf8"));s.rows[1].pending=true;writeFileSync(p,JSON.stringify(s));
  await assert.rejects(run({...args,resume:true}),/Ambiguous/);
  assert.equal(posts,2);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test("pricing rejects unsupported charges",()=>assert.throws(()=>price({pricing:{prompt:0,completion:0,request:1}}),/Unsupported/));

test("unused modality prices do not block text-only requests",()=>assert.deepEqual(price({pricing:{prompt:"0.000001",completion:"0.000002",web_search:"0.01",image:"0.02",audio:"0.03",input_cache_read:"0.0000001"}}),{prompt:0.000001+0.0000001,completion:0.000002}));

test("audio cache ignored; text cache and reasoning reserved conservatively",()=>{const p=price({pricing:{prompt:"1",completion:"2",input_audio_cache:"3",input_cache_read:"4",input_cache_write:"5",internal_reasoning:"6"}});assert.deepEqual(p,{prompt:10,completion:8});});

test("missing answer is scored as failure when model and billing are verified",async()=>{const dir=mkdtempSync(join(tmpdir(),"context-empty-"));try{const suite={suiteHash:"empty",trials:[{id:"a",system:"s",user:"u",expected:{labels:[],count:0,relatedLabel:"a"}}]};const request=async(url,opts)=>({ok:true,json:async()=>url.endsWith("/models")?{data:models.map(id=>({id,pricing:{prompt:0,completion:0}}))}:{model:JSON.parse(opts.body).model,id:"gen-test",choices:[{message:{content:null},finish_reason:"length"}],usage:{cost:0}}});const report=await run({suite,dir,execute:true,key:"fake",request});assert.equal(report.completed,2);assert.ok(report.rows.every(r=>!r.exact&&!r.syntax&&r.output===""));}finally{rmSync(dir,{recursive:true,force:true});}});
