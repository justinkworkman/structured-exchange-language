import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {parse,canonicalize} from "../dist/index.js";
const {vectors}=JSON.parse(readFileSync("conformance/canonical-profile-1.json","utf8"));
let seed=42;const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
const view=new DataView(new ArrayBuffer(8));
for(let i=0;i<10000;i++){view.setUint32(0,next());view.setUint32(4,next());const n=view.getFloat64(0);if(Number.isFinite(n)){const s=Object.is(n,-0)?"-0":String(n);vectors.push({id:"number-"+i,sxl:s,canonical:s});}}
for(const v of vectors){assert.equal(canonicalize(parse(v.sxl)),v.canonical,v.id);}
if(process.argv[2]==="generate")writeFileSync("canonical-vectors.json",JSON.stringify(vectors));
else for(const path of process.argv.slice(2)){const actual=JSON.parse(readFileSync(path,"utf8"));assert.equal(actual.length,vectors.length);for(let i=0;i<vectors.length;i++)assert.equal(actual[i],vectors[i].canonical,path+" "+vectors[i].id);console.log(path+": "+actual.length+" canonical checks passed");}
