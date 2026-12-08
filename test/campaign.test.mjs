import {test} from "node:test";
import assert from "node:assert/strict";
import {plan,checkpointCost} from "../benchmarks/campaign.mjs";
import {reserveCost,quotaDelay,requestBody} from "../benchmarks/openrouter.mjs";
const catalog=[{id:"vendor/model",pricing:{prompt:"0.000001",completion:"0.000002",input_cache_write:"0.000003",request:"0.001"},supported_parameters:["temperature","max_tokens","reasoning"]}];
const config={budgetUSD:1,repeats:2,models:[{id:"vendor/model",budgetUSD:1,maxTokens:100,reasoning:"off"}]};
const trials=[{system:"a",user:"b"}];
test("campaign estimates applicable fees and rejects over-allocation",()=>{
 const p=plan(config,catalog,trials);
 assert.ok(Math.abs(p.entries[0].estimatedCeiling-2*(1026*.000003+100*.000002+.001))<1e-12);
 assert.throws(()=>plan({...config,budgetUSD:.5},catalog,trials));
 assert.throws(()=>plan(config,[{...catalog[0],supported_parameters:[]}],trials));
 assert.throws(()=>plan(config,[{...catalog[0],pricing:{...catalog[0].pricing,unknown:1}}],trials));
 assert.equal(plan({...config,models:[{...config.models[0],budgetUSD:.001}]},catalog,trials).entries[0].withinAllocation,false);
});
test("checkpoint accounting fails closed on uncertain or invalid costs",()=>{
 assert.equal(checkpointCost({responses:[{cost:.1},{transportError:"HTTP 429"}]}),.1);
 for(const row of [{pending:true},{cost:-1},{cost:"1"},{}])assert.throws(()=>checkpointCost({responses:[row]}));
});
test("provider routing and quota reset",()=>{
 const body=requestBody(trials[0],"vendor/model",100,{prompt:0,completion:0,request:.001},false,"off","vendor");
 assert.deepEqual(body.provider.only,["vendor"]);assert.equal(body.provider.max_price.request,.001);
 assert.equal(quotaDelay(new Headers({"x-ratelimit-remaining":"0","x-ratelimit-reset":"1000000"}),100),999900);
 assert.equal(quotaDelay(new Headers(),100),0);
 assert.equal(reserveCost(trials[0],100,{prompt:0,completion:0}),0);
});
