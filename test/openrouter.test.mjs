import {test} from "node:test";
import assert from "node:assert/strict";
import {validateModel,orderTrials,requestBody,retryDelay,retryable} from "../benchmarks/openrouter.mjs";
test("free guard and explicit model",()=>{
 const m={id:"vendor/model:free",pricing:{prompt:"0",completion:"0"}};
 assert.deepEqual(validateModel(m,true),{prompt:0,completion:0});
 assert.throws(()=>validateModel({...m,id:"openrouter/free"},true));
 assert.throws(()=>validateModel({...m,pricing:{prompt:"0.01",completion:"0"}},true));
 assert.throws(()=>validateModel({...m,pricing:{}},true));
 const b=requestBody({system:"s",user:"u"},m.id,100,validateModel(m,true),true);
 assert.equal(b.provider.allow_fallbacks,false);assert.equal(b.provider.max_price.prompt,0);
});
test("seeded order covers every trial and repeat",()=>{
 const t=[{id:"a"},{id:"b"},{id:"c"}];const a=orderTrials(t,3,42);
 assert.deepEqual(a,orderTrials(t,3,42));assert.equal(new Set(a.map(x=>x.id+"/"+x.repeat)).size,9);
});

test("reasoning settings are explicit and default remains unchanged",()=>{
 const t={system:"s",user:"u"},p={prompt:0,completion:0};
 assert.equal(requestBody(t,"m",100,p,true).reasoning,undefined);
 assert.deepEqual(requestBody(t,"m",100,p,true,"off").reasoning,{enabled:false});
 assert.deepEqual(requestBody(t,"m",100,p,true,"low").reasoning,{effort:"low"});
});

test("rate limit backoff and legacy checkpoint eligibility",()=>{
 assert.equal(retryDelay(null,0),15000);
 assert.equal(retryDelay("60",1),60000);
 assert.equal(retryDelay("Thu, 01 Jan 1970 00:02:00 GMT",0,0),120000);
 assert.equal(retryDelay("invalid",2),60000);
 assert.equal(retryable({httpStatus:429,transportError:"HTTP 429",pending:false}),true);
 assert.equal(retryable({httpStatus:429,transportError:"HTTP 429",cost:0}),false);
 assert.equal(retryable({httpStatus:500,transportError:"HTTP 500"}),false);
});
