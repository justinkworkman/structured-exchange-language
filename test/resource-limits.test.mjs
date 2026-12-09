import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,ResourceLimitError} from "../dist/index.js";
const check=(fn,k)=>assert.throws(fn,e=>e instanceof ResourceLimitError&&e.limit===k);
test("parse resource boundaries",()=>{
 for(const [s,k,n] of [['"é"','maxInputBytes',4],['"abc"','maxStringLength',3],['abc','maxStringLength',3],['[1,2]','maxArrayElements',2],['{a:1,b:2}','maxObjectMembers',2],['@table(a,b)[1|2]','maxTableColumns',2],['@table(a)[1\n2]','maxTableRows',2],['@table(a)[1]','maxNodes',3],['[1]','maxDepth',1]]){
  parse(s,{limits:{[k]:n}});check(()=>parse(s,{limits:{[k]:n-1}}),k);
 }
});
test("serializer boundaries and legacy options",()=>{
 assert.equal(stringify([{a:1}],false),'[{a:1}]');
 assert.equal(stringify("é",{limits:{maxOutputBytes:4}}),'"é"');
 check(()=>stringify("é",{limits:{maxOutputBytes:3}}),"maxOutputBytes");
 check(()=>stringify([{a:1}],{limits:{maxNodes:2}}),"maxNodes");
 check(()=>stringify([1,2],{limits:{maxArrayElements:1}}),"maxArrayElements");
 check(()=>stringify({a:1,b:2},{limits:{maxObjectMembers:1}}),"maxObjectMembers");
 check(()=>stringify([{a:1,b:2}],{limits:{maxTableColumns:1}}),"maxTableColumns");
 check(()=>stringify([{a:1},{a:2}],{limits:{maxTableRows:1}}),"maxTableRows");
 check(()=>stringify("abc",{limits:{maxStringLength:2}}),"maxStringLength");
 assert.throws(()=>parse("null",{limits:{maxDepth:129}}),TypeError);
 assert.throws(()=>parse("null",{limits:{maxNodes:-1}}),TypeError);
 assert.throws(()=>parse("["),SyntaxError);
});

test("seeded expanded table budgets agree with ordinary arrays",()=>{
 let seed=42;
 for(let i=0;i<200;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=1+seed%40;
  const rows=Array.from({length:n},(_,j)=>({id:j,label:"é😀"+j}));
  const nodes=1+3*n;
  for(const tables of [true,false]){
   const s=stringify(rows,{tables,limits:{maxNodes:nodes}});
   assert.deepEqual(parse(s,{limits:{maxNodes:nodes}}),rows);
   check(()=>parse(s,{limits:{maxNodes:nodes-1}}),"maxNodes");
   check(()=>stringify(rows,{tables,limits:{maxNodes:nodes-1}}),"maxNodes");
   const bytes=Buffer.byteLength(s);
   check(()=>stringify(rows,{tables,limits:{maxOutputBytes:bytes-1}}),"maxOutputBytes");
  }
 }
});
test("sparse, cyclic, escaped and prototype edge cases",()=>{
 assert.throws(()=>stringify([{a:1},, {a:2}]),TypeError);
 const a=[];a.push(a);assert.throws(()=>stringify(a),TypeError);
 assert.equal(parse('"\\u0061"',{limits:{maxStringLength:1}}),"a");
 check(()=>parse('"😀"',{limits:{maxStringLength:1}}),"maxStringLength");
 const v=parse('@table(__proto__)[1]');
 assert.equal(Object.getPrototypeOf(v[0]),Object.prototype);
 assert.equal(v[0].__proto__,1);
});

test("UTF-8 fast paths preserve exact byte boundaries",()=>{
 const samples=["","ASCII".repeat(20000),"é","漢","😀","\ud800","\udc00","a😀é漢","\ud800a\udc00"];
 let seed=42;
 for(let i=0;i<100;i++){
  let s="";
  for(let j=0;j<40;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;s+=String.fromCharCode(seed>>>16);}
  samples.push(s);
 }
 for(const value of samples){
  const raw=JSON.stringify(value);
  const bytes=Buffer.byteLength(raw);
  assert.equal(parse(raw,{limits:{maxInputBytes:bytes}}),value);
  check(()=>parse(raw,{limits:{maxInputBytes:bytes-1}}),"maxInputBytes");
  const s=stringify(value),out=Buffer.byteLength(s);
  assert.equal(stringify(value,{limits:{maxOutputBytes:out}}),s);
  check(()=>stringify(value,{limits:{maxOutputBytes:out-1}}),"maxOutputBytes");
 }
});
