import {readFileSync,writeFileSync,renameSync,existsSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {setTimeout as sleep} from "node:timers/promises";
import {buildTrials} from "./llm.mjs";
const base="https://openrouter.ai/api/v1";
export function applicablePricing(p){
 const allowed=new Set(["prompt","completion","request","input_cache_read","input_cache_write","image","web_search","internal_reasoning"]);
 for(const [k,v] of Object.entries(p))if(v!==0&&!allowed.has(k))throw Error("Unknown additional pricing: "+k);
 // Text-only requests do not enable image or search. Reasoning may be billed separately.
 if((p.internal_reasoning??0)>0)throw Error("Separate reasoning pricing unsupported");
 return {...p,prompt:Math.max(p.prompt,p.input_cache_read??0,p.input_cache_write??0)};
}
export function reserveCost(t,maxTokens,p){
 return (Buffer.byteLength(t.system+t.user)+1024)*p.prompt+maxTokens*p.completion+(p.request??0);
}
export function quotaDelay(headers,now=Date.now()){
 const reset=Number(headers.get("x-ratelimit-reset"));
 return headers.get("x-ratelimit-remaining")==="0"&&Number.isFinite(reset)&&reset>now?reset-now:0;
}
export function price(model){
 const p=model?.pricing;
 if(!p||p.prompt==null||p.completion==null)throw Error("Missing pricing");
 const values=Object.fromEntries(Object.entries(p).map(([k,v])=>[k,Number(v)]));
 if(Object.values(values).some(v=>!Number.isFinite(v)||v<0))throw Error("Invalid pricing");
 return values;
}
export function validateModel(model,freeOnly){
 const p=price(model);
 if(!model.id||model.id==="openrouter/free"||model.id==="openrouter/auto")throw Error("Explicit model required");
 if(freeOnly&&Object.values(p).some(v=>v!==0))throw Error("Nonzero model price");
 return p;
}
export function orderTrials(trials,repeats,seed){
 let state=seed>>>0;
 const rows=Array.from({length:repeats},(_,repeat)=>trials.map(t=>({...t,repeat}))).flat();
 for(let i=rows.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[rows[i],rows[j]]=[rows[j],rows[i]];}
 return rows;
}
export function requestBody(t,model,maxTokens,p,freeOnly,reasoning="default",provider=""){
 return {...(reasoning==="default"?{}:{reasoning:reasoning==="off"?{enabled:false}:{effort:reasoning}}),model,messages:[{role:"system",content:t.system},{role:"user",content:t.user}],temperature:0,max_tokens:maxTokens,provider:{...(provider?{only:[provider]}:{}),allow_fallbacks:false,require_parameters:true,max_price:{prompt:freeOnly?0:p.prompt*1e6,completion:freeOnly?0:p.completion*1e6,request:freeOnly?0:(p.request??0)}}};
}
export function retryDelay(header,attempt,now=Date.now()){
 const seconds=header==null?NaN:Number(header);
 const hint=Number.isFinite(seconds)&&seconds>=0?seconds*1000:header?Date.parse(header)-now:NaN;
 return Math.max(15000*2**attempt,Number.isFinite(hint)?hint:0);
}
export function retryable(row){return row.httpStatus===429&&!!row.transportError&&!row.pending&&!row.usage&&row.cost==null;}
function save(path,data){writeFileSync(path+".tmp",JSON.stringify(data,null,2)+"\n",{mode:0o600});renameSync(path+".tmp",path);}
async function main(){
 const [model,path="responses.json"]=process.argv.slice(2);
 const key=process.env.OPENROUTER_API_KEY;
 const repeats=Number(process.env.SXL_REPEATS??1),seed=Number(process.env.SXL_SEED??42),budget=Number(process.env.SXL_BUDGET_USD??0),maxTokens=Number(process.env.SXL_MAX_TOKENS??8192),limit=Number(process.env.SXL_REQUEST_LIMIT??33);
 if(!key||!model||!Number.isInteger(repeats)||repeats<1||repeats>30||!Number.isSafeInteger(seed)||!Number.isFinite(budget)||budget<0||budget>10||!Number.isInteger(maxTokens)||maxTokens<1||maxTokens>16384||!Number.isInteger(limit)||limit<1||limit>990)throw Error("Invalid configuration or missing API key");
 const timeout=Number(process.env.SXL_TIMEOUT_SECONDS??600),reasoning=process.env.SXL_REASONING??"default";
 if(!Number.isInteger(timeout)||timeout<30||timeout>1800||!["default","off","low","medium","high"].includes(reasoning))throw Error("Invalid timeout or reasoning setting");
 const interval=Number(process.env.SXL_INTERVAL_SECONDS??10),retries=Number(process.env.SXL_RATE_RETRIES??3);
 if(!Number.isInteger(interval)||interval<3||interval>300||!Number.isInteger(retries)||retries<0||retries>5)throw Error("Invalid rate-limit settings");
 const headers={Authorization:"Bearer "+key,"Content-Type":"application/json"};
 const catalog=await fetch(base+"/models",{headers,signal:AbortSignal.timeout(30000)});
 if(!catalog.ok)throw Error("Model catalog HTTP "+catalog.status);
 const entry=(await catalog.json()).data.find(x=>x.id===model);
 const p=applicablePricing(validateModel(entry,budget===0));
 const provider=process.env.SXL_PROVIDER??"";
 const deadline=Number(process.env.SXL_DEADLINE_MS??0);
 if(!Number.isSafeInteger(deadline)||deadline<0)throw Error("Invalid deadline");
 const trials=buildTrials(),suiteHash=createHash("sha256").update(JSON.stringify(trials)).digest("hex");
 const settings={temperature:0,orderSeed:seed,maxTokens,budget,pricing:p,...(provider?{provider}:{}),...(reasoning==="default"?{}:{reasoning})};
 const run=existsSync(path)?JSON.parse(readFileSync(path,"utf8")):{suiteHash,model,repeats,settings,responses:[],startedAt:new Date().toISOString()};
 if(run.suiteHash!==suiteHash||run.model!==model||run.repeats!==repeats||JSON.stringify(run.settings)!==JSON.stringify(settings))throw Error("Checkpoint configuration mismatch");
 if(run.responses.some(x=>x.pending)){
  if(budget!==0)throw Error("Uncertain paid request; reconcile checkpoint manually");
  for(const row of run.responses.filter(x=>x.pending))Object.assign(row,{pending:false,transportError:"Uncertain interrupted request"});
  save(path,run);
 }
 run.attemptHistory??=[];
 const done=new Set(run.responses.filter(x=>!retryable(x)).map(x=>x.id+"/"+x.repeat));
 let spent=run.responses.reduce((s,x)=>s+(x.cost??0),0),count=0;
 for(const t of orderTrials(trials,repeats,seed)){
  if(done.has(t.id+"/"+t.repeat))continue;
  if(count>=limit||(deadline&&Date.now()+timeout*1000+30000>=deadline))break;
  // UTF-8 bytes plus framing allowance is a conservative estimate, not a provider guarantee.
  const reserve=(Buffer.byteLength(t.system+t.user)+1024)*p.prompt+maxTokens*p.completion;
  if(spent+reserve>budget){console.log("Budget estimate reached");break;}
  const previous=run.responses.find(x=>x.id===t.id&&x.repeat===t.repeat);
  if(previous){run.attemptHistory.push(previous);run.responses=run.responses.filter(x=>x!==previous);}
  const row={id:t.id,repeat:t.repeat,output:"",pending:true,startedAt:new Date().toISOString()};
  run.responses.push(row);save(path,run);
  const start=performance.now();
  let attempt=0;
  for(;;){
  count++;
  try{
  const response=await fetch(base+"/chat/completions",{method:"POST",headers,body:JSON.stringify(requestBody(t,model,maxTokens,p,budget===0,reasoning,provider)),signal:AbortSignal.timeout(timeout*1000)});
  if(response.status===429){
   const delay=Math.max(retryDelay(response.headers.get("retry-after"),attempt),quotaDelay(response.headers));
   Object.assign(row,{httpStatus:429,pending:false,transportError:"HTTP 429",retryAfterMs:delay,latencyMs:performance.now()-start});
   row.rateLimits=Object.fromEntries(["x-ratelimit-limit","x-ratelimit-remaining","x-ratelimit-reset"].map(k=>[k,response.headers.get(k)]).filter(([,v])=>v!==null));
   save(path,run);
   if(attempt>=retries||delay>300000||count>=limit||(deadline&&Date.now()+delay+timeout*1000+30000>=deadline)){console.log("Rate limited; resume later");return;}
   console.log("HTTP 429; backing off "+delay+"ms");
   await sleep(delay);
   run.attemptHistory.push({...row});
   delete row.httpStatus;delete row.transportError;delete row.retryAfterMs;delete row.rateLimits;
   row.pending=true;save(path,run);attempt++;continue;
  }
  if(!response.ok){row.httpStatus=response.status;save(path,run);throw Error("Request failed; checkpoint requires reconciliation: HTTP "+response.status);}
  const result=await response.json();
  const cost=result.usage?.cost;
  if(result.error||typeof cost!=="number"||!Number.isFinite(cost)||cost<0){save(path,run);throw Error("Missing or invalid billing metadata; reconcile checkpoint");}
  Object.assign(row,{pending:false,output:result.choices?.[0]?.message?.content??"",provider:result.provider??null,actualModel:result.model??null,generationId:result.id??null,finishReason:result.choices?.[0]?.finish_reason??null,usage:result.usage,cost,latencyMs:performance.now()-start});
  spent+=cost;save(path,run);
  if(result.model!==model||spent>budget)throw Error("Model mismatch or budget exceeded; stopped");
  console.log("Completed "+run.responses.length+"/"+trials.length*repeats+"; reported cost $"+spent.toFixed(6));
  }catch(e){
   if(budget!==0||!row.pending)throw e;
   Object.assign(row,{pending:false,transportError:String(e.message),latencyMs:performance.now()-start});
   save(path,run);
   console.log("Free request failed: "+t.id);
  }
  break;
  }
  if(count<limit)await sleep(interval*1000);
 }
 console.log("Checkpoint: "+run.responses.length+"/"+trials.length*repeats);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
