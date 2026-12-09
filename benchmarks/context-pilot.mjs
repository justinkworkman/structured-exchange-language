import {buildSuite,scoreResponse} from "./large-context.mjs";
import {mkdirSync,existsSync,readFileSync,writeFileSync,renameSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
export const models=["openai/gpt-5-mini","google/gemini-3.8-flash"];
const maxTokens=8192;
const reasoning={effort:"low"};
const base="https://openrouter.ai/api/v1";
export function price(entry){
 const p=entry?.pricing;
 if(!p||p.prompt==null||p.completion==null)throw Error("Missing pricing");
 for(const [k,v] of Object.entries(p)){
  if(v===null||v===""||!Number.isFinite(Number(v))||Number(v)<0||(!["prompt","completion","web_search","image","audio","input_audio_cache","input_cache_read","input_cache_write","internal_reasoning"].includes(k)&&Number(v)!==0))throw Error("Unsupported pricing: "+k);
 }
 return {prompt:Number(p.prompt)+Number(p.input_cache_read??0)+Number(p.input_cache_write??0),completion:Number(p.completion)+Number(p.internal_reasoning??0)};
}
export function reserve(t,p){return (Buffer.byteLength(t.system+t.user)+1024)*p.prompt+maxTokens*p.completion;}
export async function run({suite,dir,budget=2,resume=false,execute=false,request=fetch,key=process.env.OPENROUTER_API_KEY,commit=process.env.GITHUB_SHA??null}){
 if(!Number.isFinite(budget)||budget<=0||budget>2)throw Error("Budget must be >0 and <=2");
 const trials=models.flatMap(model=>suite.trials.map(t=>({model,t,id:model+"/"+t.id})));
 mkdirSync(dir,{recursive:true});
 const path=join(dir,"checkpoint.json");
 const manifest={suiteHash:suite.suiteHash,models,budget,commit,maxTokens,reasoning};
 const save=d=>{writeFileSync(path+".tmp",JSON.stringify(d,null,2));renameSync(path+".tmp",path);};
 let state={manifest,rows:[]};
 if(resume){state=JSON.parse(readFileSync(path,"utf8"));if(JSON.stringify(state.manifest)!==JSON.stringify(manifest))throw Error("Resume mismatch");}
 else if(existsSync(path))throw Error("Existing checkpoint");
 const known=new Set();
 for(const row of state.rows){if(!trials.some(t=>t.id===row.id)||known.has(row.id)||row.pending||!Number.isFinite(row.cost)||row.cost<0)throw Error("Ambiguous checkpoint");known.add(row.id);}
 let spent=state.rows.reduce((s,r)=>s+r.cost,0);
 if(!execute)return {requests:trials.length,completed:known.size,spent};
 if(!key)throw Error("Independently capped API key required");
 const headers={Authorization:"Bearer "+key,"Content-Type":"application/json"};
 const catalog=await request(base+"/models",{headers,signal:AbortSignal.timeout(30000)});
 if(!catalog.ok)throw Error("Catalog unavailable");
 const entries=(await catalog.json()).data;
 console.log("Catalog pricing:",JSON.stringify(entries.filter(e=>models.includes(e.id)).map(e=>({id:e.id,pricing:e.pricing}))));
 const prices=Object.fromEntries(models.map(m=>[m,price(entries.find(e=>e.id===m))]));
 save(state);
 for(const {model,t,id} of trials){
  if(known.has(id))continue;
  const p=prices[model];
  if(spent+reserve(t,p)>budget)throw Error("Budget reserve exceeded");
  const row={id,model,pending:true};state.rows.push(row);save(state);
  const start=Date.now();
  const response=await request(base+"/chat/completions",{method:"POST",headers,signal:AbortSignal.timeout(600000),body:JSON.stringify({model,messages:[{role:"system",content:t.system},{role:"user",content:t.user}],max_tokens:maxTokens,reasoning,usage:{include:true},plugins:[{id:"web",enabled:false}],provider:{allow_fallbacks:false,max_price:{prompt:p.prompt*1e6,completion:p.completion*1e6,request:0}}})});
  if(!response.ok)throw Error("HTTP "+response.status+"; pending request requires reconciliation");
  const result=await response.json(),output=result.choices?.[0]?.message?.content,cost=result.usage?.cost;
  const diagnostic={requestedModel:model,actualModel:result.model??null,generationId:result.id??null,provider:result.provider??null,finishReason:result.choices?.[0]?.finish_reason??null,contentType:typeof output,usage:result.usage??null,error:result.error??result.choices?.[0]?.error??null};
  row.diagnostic=diagnostic;save(state);
  console.log("Response metadata:",JSON.stringify(diagnostic));
  if(result.model!==model)throw Error("Model mismatch: "+JSON.stringify(diagnostic));
  if(!Number.isFinite(cost)||cost<0)throw Error("Missing or invalid billing: "+JSON.stringify(diagnostic));
  if(diagnostic.error)throw Error("Provider response error: "+JSON.stringify(diagnostic));
  if(typeof output!=="string"&&output!=null)throw Error("Unexpected content type");
  const answer=output??"";
  Object.assign(row,{pending:false,output:answer,cost,usage:result.usage,provider:result.provider??null,generationId:result.id,finishReason:result.choices[0].finish_reason,latencyMs:Date.now()-start,...scoreResponse(t,answer)});
  spent+=cost;save(state);
  if(spent>budget)throw Error("Reported budget exceeded");
 }
 return {requests:trials.length,completed:state.rows.length,spent,rows:state.rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [dir,budget="2",execute="false",resume="false"]=process.argv.slice(2);
 if(!["true","false"].includes(execute)||!["true","false"].includes(resume))throw Error("Invalid flags");
 const suite=buildSuite({selected:["tickets"],limits:[4096,16384,32768]});
 mkdirSync(dir,{recursive:true});writeFileSync(join(dir,"suite.json"),JSON.stringify(suite));
 const report=await run({suite,dir,budget:Number(budget),execute:execute==="true",resume:resume==="true"});
 writeFileSync(join(dir,"report.json"),JSON.stringify(report,null,2));
}
