import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {pathToFileURL} from "node:url";
export function scoreRun(suite,run){
 if(createHash("sha256").update(JSON.stringify(suite.rows)).digest("hex")!==suite.suiteHash||run.suiteHash!==suite.suiteHash||typeof run.model!=="string"||!run.model.trim()||!Number.isSafeInteger(run.repeats)||run.repeats<1)throw Error("Invalid suite or run metadata");
 const trials=new Map(suite.rows.map(t=>[t.seed+"/"+t.serverId+"/"+t.format,t]));
 const seen=new Set(),rows=[];
 for(const r of run.responses){
  const t=trials.get(r.id),key=r.id+"/"+r.repeat;
  if(!t||seen.has(key)||!Number.isInteger(r.repeat)||r.repeat<0||r.repeat>=run.repeats||!["completed","transport-error"].includes(r.status))throw Error("Invalid response "+key);
  seen.add(key);
  let syntax=false,exact=false;
  if(r.status==="completed"){
   if(typeof r.output!=="string")throw Error("Missing output");
   try{const v=JSON.parse(r.output);syntax=true;exact=isDeepStrictEqual(v,t.expected);}catch{}
  }
  const total=r.totalTokens??null;
  if(total!==null&&(!Number.isSafeInteger(total)||total<0))throw Error("Invalid usage");
  rows.push({id:r.id,repeat:r.repeat,format:t.format,status:r.status,syntax,exact,totalTokens:total});
 }
 const summary=[...new Set(suite.rows.map(t=>t.format))].map(format=>{
  const g=rows.filter(r=>r.format===format),correct=g.filter(r=>r.exact).length,expected=suite.rows.filter(t=>t.format===format).length*run.repeats;
  const complete=g.length===expected&&g.every(r=>r.status==="completed");
  return {format,expected,attempted:g.length,completed:g.filter(r=>r.status==="completed").length,correct,complete,tokensPerCorrect:complete&&correct&&g.every(r=>r.totalTokens!==null)?g.reduce((a,r)=>a+r.totalTokens,0)/correct:null};
 });
 return {model:run.model,suiteHash:suite.suiteHash,summary,rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [suite,run]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,"utf8")));
 console.log(JSON.stringify(scoreRun(suite,run),null,2));
}
