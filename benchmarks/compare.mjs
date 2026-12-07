import { stringify, parse } from "../dist/index.js";
import { datasets } from "./datasets.mjs";
import { gzipSync } from "node:zlib";
import { performance } from "node:perf_hooks";
import { isDeepStrictEqual } from "node:util";
import { writeFileSync } from "node:fs";
import os from "node:os";
const formats=[
 {name:"json",encode:JSON.stringify,decode:JSON.parse},
 {name:"sxl",encode:stringify,decode:parse},
 {name:"sxl-compact-delimiters",encode:v=>stringify(v,true,true),decode:parse},
 {name:"sxl-bare-strings",encode:v=>stringify(v,true,false,true),decode:s=>parse(s,true)},
 {name:"sxl-compact-bare",encode:v=>stringify(v,true,true,true),decode:s=>parse(s,true)},
 {name:"sxl-no-tables",encode:v=>stringify(v,false),decode:parse},
 {name:"sxl-adaptive-bytes",encode:v=>{const a=stringify(v),b=stringify(v,false);return Buffer.byteLength(a)<=Buffer.byteLength(b)?a:b;},decode:parse}
];
let tokenizers=[];
if((process.env.SXL_EXTENDED==="1" || process.argv.includes("--extended"))){
 const {stringify:yamlEncode,parse:yamlDecode}=await import("yaml");
 const {encode,decode}=await import("@toon-format/toon");
 const {getEncoding}=await import("js-tiktoken");
 formats.push({name:"yaml",encode:yamlEncode,decode:yamlDecode},{name:"toon",encode,decode});
 tokenizers=["cl100k_base","o200k_base"].map(name=>({name,encoder:getEncoding(name)}));
}
function measure(fn){
 for(let i=0;i<5;i++)fn();
 const samples=[];
 for(let r=0;r<5;r++){const start=performance.now();for(let i=0;i<20;i++)fn();samples.push((performance.now()-start)/20);}
 return samples.sort((a,b)=>a-b)[2];
}
const rows=[];
for(const [dataset,value] of Object.entries(datasets)){
 for(const {name,encode,decode} of formats){
  try{
   const payload=encode(value);
   const fidelity=isDeepStrictEqual(decode(payload),value);
   rows.push({dataset,format:name,bytes:Buffer.byteLength(payload),gzipBytes:gzipSync(payload,{level:9}).length,tokens:Object.fromEntries(tokenizers.map(({name,encoder})=>[name,encoder.encode(payload,[],[]).length])),fidelity,encodeMs:measure(()=>encode(value)),decodeMs:measure(()=>decode(payload))});
  }catch(error){rows.push({dataset,format:name,fidelity:false,error:String(error)});}
 }
}
const report={node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,extended:(process.env.SXL_EXTENDED==="1" || process.argv.includes("--extended")),rows};
writeFileSync("benchmark-report.json",JSON.stringify(report,null,2)+"\n");
console.table(rows.map(({tokens,...r})=>({...r,...tokens})));
if(rows.some(r=>!r.fidelity))process.exitCode=1;
