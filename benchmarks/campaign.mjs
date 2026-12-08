import {parse} from "../dist/index.js";
import {buildTrials} from "./llm.mjs";
import {validateModel,applicablePricing,reserveCost} from "./openrouter.mjs";
import {readFileSync,writeFileSync,mkdirSync,existsSync,openSync,closeSync,unlinkSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
export function plan(config,catalog,trials=buildTrials()){
 const {budgetUSD,repeats,models}=config;
 if(!Number.isFinite(budgetUSD)||budgetUSD<0||budgetUSD>10||!Number.isInteger(repeats)||repeats<1||repeats>30||!Array.isArray(models)||!models.length)throw Error("Invalid campaign");
 let allocated=0;const seen=new Set();
 const entries=models.map(m=>{
  if(typeof m.id!=="string"||seen.has(m.id)||!Number.isFinite(m.budgetUSD)||m.budgetUSD<0||!Number.isInteger(m.maxTokens)||m.maxTokens<1||m.maxTokens>16384||!["default","off","low","medium","high"].includes(m.reasoning??"default")||(m.provider!==undefined&&typeof m.provider!=="string"))throw Error("Invalid model allocation");
  seen.add(m.id);allocated+=m.budgetUSD;
  const entry=catalog.find(x=>x.id===m.id);
  const pricing=applicablePricing(validateModel(entry,m.budgetUSD===0));
  const params=entry.supported_parameters;
  if(!Array.isArray(params)||!["temperature","max_tokens"].every(x=>params.includes(x))||((m.reasoning??"default")!=="default"&&!params.includes("reasoning")))throw Error("Unsupported or unknown parameters: "+m.id);
  const estimate=trials.reduce((a,t)=>a+reserveCost(t,m.maxTokens,pricing),0)*repeats;
  return {...m,pricing,estimatedCeiling:estimate,withinAllocation:estimate<=m.budgetUSD};
 });
 if(allocated>budgetUSD+1e-10)throw Error("Allocations exceed campaign budget");
 return {budgetUSD,repeats,allocated,entries};
}
export function checkpointCost(run){
 if(run.responses.some(r=>r.pending))throw Error("Uncertain request; reconcile before campaign resume");
 return run.responses.reduce((sum,r)=>{
  if(r.cost==null){if(r.transportError)return sum;throw Error("Missing checkpoint cost");}
  if(typeof r.cost!=="number"||!Number.isFinite(r.cost)||r.cost<0)throw Error("Invalid checkpoint cost");
  return sum+r.cost;
 },0);
}
async function main(){
 const [mode,configPath,dir="evaluation-campaign"]=process.argv.slice(2);
 if(!["plan","run"].includes(mode)||!configPath)throw Error("Usage: campaign.mjs plan|run config.sxl [directory]");
 const config=parse(readFileSync(configPath,"utf8"));
 const key=process.env.OPENROUTER_API_KEY;
 if(mode==="run"&&!key)throw Error("Missing API key");
 const response=await fetch("https://openrouter.ai/api/v1/models",{signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error("Catalog HTTP "+response.status);
 const p=plan(config,(await response.json()).data);
 console.log(JSON.stringify(p,null,2));
 if(mode==="plan")return;
 if(p.entries.some(m=>!m.withinAllocation))throw Error("Estimated ceiling exceeds allocation; adjust configuration before running");
 mkdirSync(dir,{recursive:true});
 const lock=join(dir,"campaign.lock"),fd=openSync(lock,"wx");
 try{
 const identity=createHash("sha256").update(JSON.stringify(config)).digest("hex"),manifest=join(dir,"manifest.json");
 if(existsSync(manifest)){if(JSON.parse(readFileSync(manifest,"utf8")).identity!==identity)throw Error("Campaign configuration changed");}
 else writeFileSync(manifest,JSON.stringify({identity,config,plan:p},null,2));
 const files=p.entries.map((m,i)=>join(dir,"model-"+i+".json"));
 const read=i=>existsSync(files[i])?JSON.parse(readFileSync(files[i],"utf8")):null;
 const total=()=>p.entries.reduce((s,m,i)=>{const run=read(i);if(!run)return s;if(run.model!==m.id||run.settings?.budget!==m.budgetUSD||run.repeats!==p.repeats)throw Error("Checkpoint mismatch");const cost=checkpointCost(run);if(cost>m.budgetUSD)throw Error("Model budget exceeded");return s+cost;},0);
 const deadline=Date.now()+105*60*1000;
 const reports=[];
 for(let i=0;i<p.entries.length;i++){
  const m=p.entries[i],prior=read(i),spent=total();
  if(spent>p.budgetUSD||spent-(prior?checkpointCost(prior):0)+m.budgetUSD>p.budgetUSD+1e-10)throw Error("Campaign budget exhausted");
  if(Date.now()+630000>=deadline)break;
  const result=spawnSync(process.execPath,["benchmarks/openrouter.mjs",m.id,files[i]],{stdio:"inherit",env:{...process.env,SXL_BUDGET_USD:String(m.budgetUSD),SXL_REPEATS:String(p.repeats),SXL_MAX_TOKENS:String(m.maxTokens),SXL_REASONING:m.reasoning??"default",SXL_PROVIDER:m.provider??"",SXL_SEED:String(config.seed??42),SXL_REQUEST_LIMIT:"990",SXL_TIMEOUT_SECONDS:"600",SXL_DEADLINE_MS:String(deadline)}});
  if(result.error||result.status!==0)throw Error("Model runner stopped; inspect checkpoint");
  if(total()>p.budgetUSD)throw Error("Campaign budget exceeded");
  if(existsSync(files[i])){
   const report=join(dir,"report-"+i+".json");
   const scored=spawnSync(process.execPath,["benchmarks/llm.mjs","score-partial",files[i],report],{stdio:"inherit"});
   if(scored.status!==0)throw Error("Scoring failed");
   reports.push(JSON.parse(readFileSync(report,"utf8")));
  }
 }
 const complete=reports.length===p.entries.length&&reports.every(r=>r.complete);
 writeFileSync(join(dir,"campaign-report.json"),JSON.stringify({complete,reportedCost:total(),models:reports.map(({rows,matched,...r})=>r)},null,2));
 if(!complete)process.exitCode=1;
 }finally{closeSync(fd);unlinkSync(lock);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
