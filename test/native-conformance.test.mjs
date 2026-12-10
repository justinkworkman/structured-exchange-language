import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,canonicalize,toJSON,NativeJSONError,isNativeScalar} from "../dist/index.js";
const profile={profile:"sxl-core-0.3-canonical-1"};
test("native identity is distinct from ordinary numbers and records",()=>{
 const v=parse('[1,@int(1),@decimal(1),{kind:int,value:1}]');
 assert.deepEqual(v.map(isNativeScalar),[false,true,true,false]);
 assert.notDeepEqual(v[1],v[2]);
 assert.ok(Object.isFrozen(v[1]));
 assert.equal(canonicalize(v,profile),'[1,@int(1),@decimal(1),{kind:int,value:1}]');
});
test("empty and all-null declarations erase metadata",()=>{
 for(const s of ["@array(int)[]","@table(a:date)[]"])assert.equal(stringify(parse(s)),"[]");
 assert.equal(stringify(parse("@array(int?)[null,null]")),"[null,null]");
});
test("JSON projection preserves exact payload strings and pointer escaping",()=>{
 const s='{"a/b~c":[@int(9007199254740993),@decimal(-0.0100)]}';
 assert.throws(()=>toJSON(s),e=>e instanceof NativeJSONError&&e.location==="/a~1b~0c/0");
 assert.deepEqual(JSON.parse(toJSON(s,{native:"string"})),{"a/b~c":["9007199254740993","-0.01"]});
});
test("seeded exact-number structural and canonical round trips",()=>{
 let seed=0x5a17;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 for(let i=0;i<200;i++){
  const kind=i%2?"int":"decimal";
  const cells=Array.from({length:1+next()%12},()=>{
   if(next()%5===0)return "null";
   const whole=String(next())+String(next()).padStart(10,"0");
   return (next()%2?"-":"")+whole+(kind==="decimal"?"."+String(next()).padStart(10,"0")+"00":"");
  });
  const v=parse("@array("+kind+"?)["+cells.join(",")+"]");
  const inline=stringify(v,{structural:false}),compact=stringify(v);
  assert.deepEqual(parse(compact),v);
  assert.ok(Buffer.byteLength(compact)<=Buffer.byteLength(inline));
  assert.equal(canonicalize(parse(compact),profile),canonicalize(parse(inline),profile));
 }
});
