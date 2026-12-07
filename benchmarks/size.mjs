import {stringify,parse} from "../dist/index.js";
import {performance} from "node:perf_hooks";
for(const [name,data] of Object.entries({records:Array.from({length:1000},(_,id)=>({id,name:"Customer "+id,active:true})),nested:{config:{enabled:true,regions:["US","EU"]}}})) {
 const json=JSON.stringify(data),sxl=stringify(data);
 const start=performance.now(); for(let i=0;i<100;i++)parse(sxl);
 const sxlMs=performance.now()-start;
 const jstart=performance.now();for(let i=0;i<100;i++)JSON.parse(json);
 console.log({name,jsonBytes:Buffer.byteLength(json),sxlBytes:Buffer.byteLength(sxl),sxlMs,jsonMs:performance.now()-jstart});
}
