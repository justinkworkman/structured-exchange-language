import {performance} from "node:perf_hooks";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import assert from "node:assert/strict";
import * as current from "../dist/index.js";
const base=await import(pathToFileURL(resolve(process.argv[2])).href);
const fixtures={table:Array.from({length:1000},(_,id)=>({id,name:"Server"+id,active:true})),nested:Array.from({length:1000},(_,id)=>({id,details:{tags:["alpha","beta"],text:"é😀".repeat(20)}})),text:"a".repeat(100000)};
for(const [name,value] of Object.entries(fixtures)){
 const s=base.stringify(value);
 assert.equal(current.stringify(value),s);
 assert.deepEqual(current.parse(s),base.parse(s));
 for(const op of ["parse","stringify"]){
  const input=op==="parse"?s:value;
  const samples=[[],[]];
  const impl=[base,current];
  for(const m of impl)for(let i=0;i<10;i++)m[op](input);
  for(let round=0;round<7;round++)for(const j of round%2?[1,0]:[0,1]){
   const t=performance.now();for(let i=0;i<30;i++)impl[j][op](input);
   samples[j].push((performance.now()-t)/30);
  }
  const [baseline,updated]=samples.map(a=>a.sort((a,b)=>a-b)[3]);
  console.log(JSON.stringify({name,op,baselineMs:baseline,updatedMs:updated,ratio:updated/baseline}));
 }
}
