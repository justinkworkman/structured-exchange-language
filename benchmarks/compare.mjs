import { stringify, parse } from "../dist/index.js";
import { datasets } from "./datasets.mjs";
import { gzipSync } from "node:zlib";
import { performance } from "node:perf_hooks";
import { isDeepStrictEqual } from "node:util";
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
const baselineSource=readFileSync(new URL("./baseline-v01.ts.txt",import.meta.url),"utf8");
const baselineJS=ts.transpileModule(baselineSource,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const baseline=await import("data:text/javascript;base64,"+Buffer.from(baselineJS).toString("base64"));
const formats=[
 {name:"sxl-v01-pinned",encode:baseline.stringify,decode:baseline.parse},
 {name:"json",encode:JSON.stringify,decode:JSON.parse},
 {name:"sxl-v02",encode:stringify,decode:parse},
 {name:"sxl-v02-legacy-payload",encode:baseline.stringify,decode:parse},
 {name:"sxl-v02-no-tables",encode:v=>stringify(v,false),decode:parse}
];
let tokenizers=[];
if((process.env.SXL_EXTENDED==="1" || process.argv.includes("--extended"))){
 const {stringify:yamlEncode,parse:yamlDecode}=await import("yaml");
 const {encode,decode}=await import("@toon-format/toon");
 const {getEncoding}=await import("js-tiktoken");
 const msgpack=await import("@msgpack/msgpack");
 const {Encoder,Decoder}=await import("cbor-x");
 const toml=(await import("@iarna/toml")).default;
 const cborEncoder=new Encoder({useRecords:false,structuredClone:false});
 const cborDecoder=new Decoder({useRecords:false});
 formats.push(
  {name:"messagepack",binary:true,encode:msgpack.encode,decode:msgpack.decode},
  {name:"cbor",binary:true,encode:v=>cborEncoder.encode(v),decode:v=>cborDecoder.decode(v)},
  {name:"toml",encode:toml.stringify,decode:toml.parse,unsupported:tomlUnsupported}
 );
 formats.push({name:"yaml",encode:yamlEncode,decode:yamlDecode},{name:"toon",encode,decode});
 tokenizers=["cl100k_base","o200k_base"].map(name=>({name,encoder:getEncoding(name)}));
}
function tomlUnsupported(v){
 if(v===null || typeof v!=="object" || Array.isArray(v))return "TOML requires a root table";
 function containsNull(x){return x===null || (typeof x==="object" && Object.values(x).some(containsNull));}
 return containsNull(v)?"TOML has no null value":undefined;
}
function measure(fn){
 for(let i=0;i<5;i++)fn();
 const samples=[];
 for(let r=0;r<5;r++){const start=performance.now();for(let i=0;i<20;i++)fn();samples.push((performance.now()-start)/20);}
 return samples.sort((a,b)=>a-b)[2];
}
const rows=[];
for(const [dataset,value] of Object.entries(datasets)){
 for(const {name,encode,decode,binary=false,unsupported} of formats){
  const reason=unsupported?.(value);
  if(reason){rows.push({dataset,format:name,status:"unsupported",reason});continue;}
  try{
   const payload=encode(value);
   const fidelity=isDeepStrictEqual(decode(payload),value);
   const tokenText=binary?Buffer.from(payload).toString("base64"):payload;
   rows.push({dataset,format:name,status:fidelity?"ok":"lossy",representation:binary?"binary":"utf8",tokenRepresentation:binary?"base64":"utf8",bytes:Buffer.byteLength(payload),gzipBytes:gzipSync(payload,{level:9}).length,tokenTextBytes:Buffer.byteLength(tokenText),tokens:Object.fromEntries(tokenizers.map(({name,encoder})=>[name,encoder.encode(tokenText,[],[]).length])),fidelity,encodeMs:measure(()=>encode(value)),decodeMs:measure(()=>decode(payload))});
  }catch(error){rows.push({dataset,format:name,status:"error",fidelity:false,error:String(error)});}
 }
}
const report={baselineCommit:"2d050162c8c1d2f8f2db8be1aa73f1594ad82ab2",node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,extended:(process.env.SXL_EXTENDED==="1" || process.argv.includes("--extended")),rows};
writeFileSync("benchmark-report.json",JSON.stringify(report,null,2)+"\n");
console.table(rows.map(({tokens,...r})=>({...r,...tokens})));
if(rows.some(r=>r.status!=="unsupported"&&!r.fidelity))process.exitCode=1;
