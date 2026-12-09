import {readFileSync,writeFileSync} from "node:fs";
import {parse,stringify} from "../dist/index.js";
import assert from "node:assert/strict";
const suite=JSON.parse(readFileSync(new URL("./core-0.2.json",import.meta.url)));
let seed=42;
const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8;};
const pick=a=>a[next()%a.length];
const scalars=[null,true,false,0,1,-1,Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER,Number.MIN_VALUE,Number.MAX_VALUE,0.125,"","true","é漢😀","line\nquote\"","__proto__"];
function value(depth){
 if(!depth)return pick(scalars);
 switch(next()%4){
 case 0:return Array.from({length:next()%5},()=>value(depth-1));
 case 1:return Object.fromEntries(Array.from({length:next()%5},(_,i)=>["k"+i,value(depth-1)]));
 default:return pick(scalars);
 }
}
function add(id,v){
 for(const tables of [true,false]){
  const sxl=stringify(v,tables);
  assert.deepEqual(parse(sxl),v);
  suite.valid.push({id:id+(tables?"-table":"-array"),sxl,value:v});
 }
}
for(const [i,v] of scalars.entries())add("scalar-"+i,v);
add("special-keys",Object.fromEntries([["__proto__",1],["constructor",2],["a",3],["A",4],["",5],["漢",6]]));
for(let i=0;i<250;i++){
 add("seed-"+i,value(4));
 add("rows-"+i,Array.from({length:1+next()%8},(_,id)=>({id,name:pick(scalars),data:value(2)})));
}
for(let i=0;i<100;i++){
 const v=next()%10000;
 for(const [kind,sxl] of [["duplicate","{a:"+v+",a:0}"],["trailing","["+v+",]"],["arity","@table(a,b)["+v+"]"],["extra",""+v+" null"]]){
  assert.throws(()=>parse(sxl),SyntaxError);
  suite.invalid.push({id:"bad-"+kind+"-"+i,sxl});
 }
}
writeFileSync(process.argv[2],JSON.stringify(suite));
console.log(JSON.stringify({seed:42,valid:suite.valid.length,invalid:suite.invalid.length}));
