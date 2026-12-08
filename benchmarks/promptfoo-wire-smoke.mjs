import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {config,report} from "./promptfoo-pilot.mjs";
import {buildTrials} from "./llm.mjs";
const [cli]=process.argv.slice(2);
const model="openai/gpt-5-mini",c=config(model),t=buildTrials().find(t=>t.id==="lookup-5/sxl");
c.tests=c.tests.filter(x=>x.vars.trialId===t.id);
const requests=[];
const server=createServer(async(req,res)=>{
 let body="";
 for await(const chunk of req)body+=chunk;
 requests.push({path:req.url,body:JSON.parse(body)});
 res.setHeader("Content-Type","application/json");
 res.end(JSON.stringify({id:"mock",object:"chat.completion",created:1,model,choices:[{index:0,finish_reason:"stop",message:{role:"assistant",content:JSON.stringify(t.expected),reasoning:"mock reasoning must not enter output"}}],usage:{prompt_tokens:100,completion_tokens:20,total_tokens:120,completion_tokens_details:{reasoning_tokens:10},cost:0}}));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try{
 c.providers[0].config.apiBaseUrl="http://127.0.0.1:"+server.address().port+"/api/v1";
 mkdirSync("pilot",{recursive:true});
 writeFileSync("pilot/wire-config.json",JSON.stringify(c));
 const child=spawn(cli,["eval","-c","pilot/wire-config.json","-o","pilot/wire-raw.json","--no-cache"],{stdio:"inherit",env:{...process.env,OPENROUTER_API_KEY:"mock-only"}});
 await new Promise((resolve,reject)=>{child.on("error",reject);child.on("exit",code=>code===0?resolve():reject(Error("Promptfoo exited "+code)));});
 assert.equal(requests.length,1);
 assert.equal(requests[0].path,"/api/v1/chat/completions");
 assert.deepEqual(requests[0].body.messages,[{role:"system",content:t.system},{role:"user",content:t.user}]);
 assert.equal(requests[0].body.provider.allow_fallbacks,false);
 const result=report(JSON.parse(readFileSync("pilot/wire-raw.json","utf8")),model);
 assert.equal(result.rows[0].output,JSON.stringify(t.expected));
 assert.equal(result.rows[0].exact,true);
 assert.equal(result.rows[0].usage.completionDetails.reasoning,10);
 writeFileSync("pilot/wire-request.json",JSON.stringify(requests,null,2));
}finally{server.close();}
