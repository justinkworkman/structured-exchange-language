import {buildTrials,score} from "./llm.mjs";
import {orderTrials} from "./openrouter.mjs";
import {writeFileSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
export function config(model,offline=false){
 const trials=buildTrials();
 if(!offline&&!/^[a-z0-9_.-]+\/[a-z0-9_.:-]+$/i.test(model))throw Error("Exact model ID required");
 if(!offline&&["openrouter/auto","openrouter/free"].includes(model))throw Error("Router aliases prohibited");
 return {description:"SXL core 0.2 pilot (final content only)",prompts:["{{messages}}"],providers:[offline?"echo":{id:"openrouter:"+model,config:{max_tokens:8192,showThinking:false,passthrough:{provider:{allow_fallbacks:false}}}}],tests:orderTrials(trials,1,42).map(t=>({description:t.id,vars:{trialId:t.id,messages:JSON.stringify([{role:"system",content:t.system},{role:"user",content:t.user}])},...(offline?{providerOutput:t.kind==="comprehension"||t.format==="json"?JSON.stringify(t.expected):t.format==="sxl"?JSON.stringify(t.expected):"invalid TOON"}:{})})),evaluateOptions:{maxConcurrency:1,repeat:1,delay:3000,cache:false,timeoutMs:600000,maxEvalTimeMs:6000000},sharing:false};
}
export function report(raw,model){
 const trials=buildTrials(),byId=new Map(trials.map(t=>[t.id,t])),seen=new Set();
 if(!Array.isArray(raw.results?.results))throw Error("Unknown Promptfoo export shape");
 const rows=raw.results.results.map(r=>{
  const id=r.vars?.trialId??r.testCase?.vars?.trialId;
  if(!byId.has(id)||seen.has(id))throw Error("Invalid or duplicate trial ID");
  seen.add(id);
  const response=r.response??{},output=response.output;
  const error=response.error??r.error??(typeof output!=="string"?"Non-string or missing output":null);
  return {id,format:byId.get(id).format,kind:byId.get(id).kind,output:typeof output==="string"?output:null,error,...(error?{syntax:null,exact:null}:score(byId.get(id),output)),usage:response.tokenUsage??null,cost:response.cost??null,metadata:response.metadata??null,latencyMs:r.latencyMs??response.latencyMs??null,cached:response.cached??null};
 });
 const complete=rows.length===trials.length&&rows.every(r=>!r.error);
 const knownCosts=rows.every(r=>typeof r.cost==="number"&&Number.isFinite(r.cost)&&r.cost>=0);
 return {model,adapterVersion:2,showThinking:false,suiteHash:createHash("sha256").update(JSON.stringify(trials)).digest("hex"),complete,expected:trials.length,reportedCost:knownCosts?rows.reduce((s,r)=>s+r.cost,0):null,summary:["json","sxl","toon"].map(format=>{const group=rows.filter(r=>r.format===format);return {format,completed:group.filter(r=>!r.error).length,syntax:group.filter(r=>r.syntax).length,exact:group.filter(r=>r.exact).length};}),rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,model,path,out]=process.argv.slice(2);
 if(mode==="config"||mode==="offline")writeFileSync(path,JSON.stringify(config(model,mode==="offline"),null,2));
 else if(mode==="report"){const result=report(JSON.parse(readFileSync(path,"utf8")),model);writeFileSync(out,JSON.stringify(result,null,2));if(!result.complete)process.exitCode=1;}
 else throw Error("Expected config, offline or report");
}
