import {profileConfig,profileReport} from "./instruction-profiles.mjs";
import {buildTrials} from "./llm.mjs";
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync} from "node:fs";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {pathToFileURL} from "node:url";
export const selectedProfiles=["minimal","task-aware","exchange"];
export function plan(models,repeats,seed=42){
 if(!Array.isArray(models)||models.length<1||models.length>3||new Set(models).size!==models.length)throw Error("Choose one to three distinct models");
 if(!Number.isInteger(repeats)||repeats<1||repeats>3)throw Error("Repeats must be 1–3");
 if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error("Invalid seed");
 for(const m of models)profileConfig(m,"minimal");
 const cells=models.flatMap(model=>selectedProfiles.flatMap(profile=>Array.from({length:repeats},(_,i)=>({model,profile,repeat:i+1}))));
 let state=seed;
 for(let i=cells.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[cells[i],cells[j]]=[cells[j],cells[i]];}
 return cells.map((c,i)=>({...c,id:"cell-"+String(i+1).padStart(2,"0")}));
}
const metrics={input:r=>r.usage?.prompt,completion:r=>r.usage?.completion,reasoning:r=>r.usage?.completionDetails?.reasoning,total:r=>typeof r.usage?.prompt==="number"&&typeof r.usage?.completion==="number"?r.usage.prompt+r.usage.completion:null,cost:r=>r.cost,latencyMs:r=>r.latencyMs};
function stats(values){
 if(!values.length||values.some(v=>typeof v!=="number"||!Number.isFinite(v)||v<0))return null;
 const sorted=[...values].sort((a,b)=>a-b),n=sorted.length,mean=sorted.reduce((a,b)=>a+b,0)/n;
 return {n,sum:mean*n,mean,median:(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2,min:sorted[0],max:sorted[n-1],sd:n>1?Math.sqrt(sorted.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)):null};
}
export function aggregate(cells,reports){
 const trials=buildTrials(),groups=[],matched=[];
 for(const model of new Set(cells.map(c=>c.model)))for(const profile of selectedProfiles){
  const subset=cells.filter(c=>c.model===model&&c.profile===profile);
  for(const format of ["json","sxl","toon"])for(const kind of ["all","comprehension","generation"]){
   const rows=subset.flatMap(c=>(reports[c.id]?.rows??[]).filter(r=>r.format===format&&(kind==="all"||r.kind===kind)));
   const expected=subset.length*trials.filter(t=>t.format===format&&(kind==="all"||t.kind===kind)).length;
   groups.push({model,profile,format,kind,expected,completed:rows.filter(r=>!r.error).length,exact:rows.filter(r=>r.exact).length,metrics:Object.fromEntries(Object.entries(metrics).map(([k,get])=>[k,stats(rows.map(get))]))});
  }
  for(const other of ["sxl","toon"]){
   const pairs=[];
   for(const c of subset){const rows=reports[c.id]?.rows??[];for(const a of rows.filter(r=>r.format==="json"&&r.exact&&!r.error)){const b=rows.find(r=>r.id===a.id.replace(/\/json$/,"/"+other)&&r.exact&&!r.error);if(b)pairs.push([a,b]);}}
   matched.push({model,profile,other,count:pairs.length,metrics:Object.fromEntries(Object.entries(metrics).map(([k,get])=>[k,{json:stats(pairs.map(p=>get(p[0]))),other:stats(pairs.map(p=>get(p[1])))}]))});
  }
 }
 return {complete:cells.every(c=>reports[c.id]?.complete===true),plannedCells:cells.length,completedCells:cells.filter(c=>reports[c.id]?.complete).length,groups,matched};
}
export function run({models,repeats,seed,budget,execute,dir,cli,resume=false,limit=27}){
 const cells=plan(models,repeats,seed);
 if(!Number.isFinite(budget)||budget<=0||budget>10)throw Error("Budget must be >0 and <=10 USD");
 if(execute&&(!process.env.OPENROUTER_API_KEY||!cli))throw Error("Capped key and Promptfoo executable required");
 mkdirSync(dir,{recursive:true});const manifest=join(dir,"manifest.json");
 if(!Number.isInteger(limit)||limit<1||limit>27)throw Error("Invalid cell limit");
 const save=(name,data)=>{const p=join(dir,name);writeFileSync(p+".tmp",JSON.stringify(data,null,2));renameSync(p+".tmp",p);};
 const expected={models,repeats,seed,budget,execute,cells,requests:cells.length*buildTrials().length,commit:process.env.GITHUB_SHA??null};
 if(existsSync(manifest)){if(!resume||JSON.stringify(JSON.parse(readFileSync(manifest,"utf8")))!==JSON.stringify(expected))throw Error("Resume manifest mismatch");}else{if(resume)throw Error("Missing resume manifest");save("manifest.json",expected);}
 if(!execute)return;
 const reports={};let spent=0;
 try{
  for(const c of cells){
   const folder=join(dir,c.id);
   if(!existsSync(folder))continue;
   if(!existsSync(join(folder,"raw.json"))||!existsSync(join(folder,"config.json")))throw Error("Ambiguous interrupted cell: "+c.id);
   const cfg=profileConfig(c.model,c.profile);
   if(JSON.stringify(JSON.parse(readFileSync(join(folder,"config.json"),"utf8")))!==JSON.stringify(cfg))throw Error("Resume config mismatch: "+c.id);
   const report=profileReport(JSON.parse(readFileSync(join(folder,"raw.json"),"utf8")),c.model,c.profile);
   if(!report.complete||!Number.isFinite(report.reportedCost)||report.reportedCost<0)throw Error("Incomplete or unknown billing: "+c.id);
   reports[c.id]=report;spent+=report.reportedCost;
  }
  let started=0;
  for(const c of cells){
   if(reports[c.id])continue;
   if(started>=limit)break;
   if(spent>=budget)throw Error("Reported spending threshold reached");
   const folder=join(dir,c.id);mkdirSync(folder);started++;
   const cfg=profileConfig(c.model,c.profile);writeFileSync(join(folder,"config.json"),JSON.stringify(cfg,null,2));
   writeFileSync(join(folder,"started.json"),JSON.stringify(c));
   const result=spawnSync(cli,["eval","-c",join(folder,"config.json"),"-o",join(folder,"raw.json"),"--no-cache"],{stdio:"inherit",timeout:6600000});
   if(result.status!==0)throw Error("Promptfoo failed: "+c.id);
   const report=profileReport(JSON.parse(readFileSync(join(folder,"raw.json"),"utf8")),c.model,c.profile);
   reports[c.id]=report;writeFileSync(join(folder,"report.json"),JSON.stringify(report,null,2));
   if(!report.complete||typeof report.reportedCost!=="number"||!Number.isFinite(report.reportedCost)||report.reportedCost<0)throw Error("Incomplete or unknown billing: "+c.id);
   spent+=report.reportedCost;
   save("progress.json",{spent,completed:Object.keys(reports)});
   if(spent>budget)throw Error("Reported spending exceeded threshold");
  }
 }finally{save("aggregate.json",{...aggregate(cells,reports),reportedCost:spent});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [models,repeats,seed,budget,execute,dir,cli,resume="false",limit="27"]=process.argv.slice(2);
 if(!["true","false"].includes(execute))throw Error("Explicit execute flag required");
 run({models:models.split(",").map(s=>s.trim()),repeats:Number(repeats),seed:Number(seed),budget:Number(budget),execute:execute==="true",dir,cli,resume:resume==="true",limit:Number(limit)});
}
