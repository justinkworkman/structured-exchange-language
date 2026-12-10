import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {parse,canonicalize,stringify} from "../dist/index.js";
const {vectors}=JSON.parse(readFileSync("conformance/canonical-profile-1.json","utf8"));
let seed=42;const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
const view=new DataView(new ArrayBuffer(8));
for(let i=0;i<10000;i++){view.setUint32(0,next());view.setUint32(4,next());const n=view.getFloat64(0);if(Number.isFinite(n)){const s=Object.is(n,-0)?"-0":String(n);vectors.push({id:"number-"+i,sxl:s,canonical:s});}}
// Reference-derived expected output, with permuted source insertion order.
const keys=["z","a","10","2","","é","😀","\ue000","__proto__","A"];
const scalars=[null,true,false,-0,1e-7,1e21,"true","abc","é","e\u0301","\ud800","\n"];
const pick=a=>a[(next()>>>8)%a.length];
function value(depth){
 if(depth===0)return pick(scalars);
 switch((next()>>>8)%3){
 case 0:return pick(scalars);
 case 1:return Array.from({length:(next()>>>8)%5},()=>value(depth-1));
 default:return Object.fromEntries(keys.filter(()=>((next()>>>8)%3)===0).map(k=>[k,value(depth-1)]));
 }
}
function reverse(v){if(Array.isArray(v))return v.map(reverse);if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reverse(x)]));return v;}
for(let i=0;i<500;i++){
 const v={z:value(4),a:value(4),rows:[{z:value(2),a:value(2)},{z:value(2),a:value(2)}]};
 const canonical=canonicalize(v);
 for(const [mode,x,tables] of [["plain",v,false],["permuted",reverse(v),false],["table",v,true]])vectors.push({id:"nested-"+i+"-"+mode,sxl:stringify(x,tables),canonical});
}
for(const v of vectors){assert.equal(canonicalize(parse(v.sxl)),v.canonical,v.id);}
if(process.argv[2]==="generate")writeFileSync("canonical-vectors.json",JSON.stringify(vectors));
else for(const path of process.argv.slice(2)){const actual=JSON.parse(readFileSync(path,"utf8"));assert.equal(actual.length,vectors.length);for(let i=0;i<vectors.length;i++)assert.equal(actual[i],Buffer.from(vectors[i].canonical,"utf8").toString("hex").toUpperCase(),path+" "+vectors[i].id);console.log(path+": "+actual.length+" canonical UTF-8 byte checks passed");}
