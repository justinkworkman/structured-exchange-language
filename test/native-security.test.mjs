import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,canonicalize,isNativeScalar,parseNativeScalar,ExactNumberLimitError,ResourceLimitError} from "../dist/index.js";
const limit=(name)=>e=>e instanceof ResourceLimitError&&e.limit===name;
test("exact digits bounded in every native syntax",()=>{
 for(const s of ["@int(1234)","@decimal(1.234)","@array(int)[1234]","@table(a:decimal)[\n1.234\n]"]){
  assert.throws(()=>parse(s,{limits:{maxExactNumberDigits:3}}),ExactNumberLimitError);
  assert.doesNotThrow(()=>parse(s,{limits:{maxExactNumberDigits:4}}));
 }
 assert.throws(()=>parse("@int("+"9".repeat(4097)+")"),ExactNumberLimitError);
 assert.throws(()=>parse("@decimal(0."+"0".repeat(4096)+")"),ExactNumberLimitError);
});
test("serialization checks normalized digit counts",()=>{
 for(const s of ["@int(-1234)","@decimal(-0.123)"]){
  const v=parse(s);
  assert.throws(()=>stringify(v,{limits:{maxExactNumberDigits:3}}),limit("maxExactNumberDigits"));
  assert.equal(stringify(v,{limits:{maxExactNumberDigits:4}}),s);
  assert.throws(()=>canonicalize(v,{profile:"sxl-core-0.3-canonical-1",limits:{maxExactNumberDigits:3}}),limit("maxExactNumberDigits"));
 }
 assert.equal(stringify(parse("@decimal(-0.0000)"),{limits:{maxExactNumberDigits:1}}),"@decimal(0)");
});
test("typed collections cannot bypass resource budgets",()=>{
 const a="@array(int)[1,2,3]",t="@table(a:int,b:date)[\n1|2024-01-01\n2|2024-01-02\n]";
 for(const [s,k,n] of [[a,"maxNodes",3],[a,"maxArrayElements",2],[a,"maxDepth",0],[t,"maxNodes",6],[t,"maxTableRows",1],[t,"maxTableColumns",1],[t,"maxObjectMembers",1],[t,"maxDepth",1]]){
  assert.throws(()=>parse(s,{limits:{[k]:n}}),limit(k));
 }
 assert.throws(()=>stringify(parse(t),{limits:{maxNodes:6}}),limit("maxNodes"));
});
test("native branding rejects forged records and prototype lookalikes",()=>{
 const v=parseNativeScalar("int","1");
 assert.ok(Object.isFrozen(v));
 assert.equal(isNativeScalar({...v}),false);
 assert.equal(isNativeScalar(Object.create(v)),false);
 assert.equal(isNativeScalar({kind:"int",value:1}),false);
 assert.equal(stringify({kind:"int",value:1}),"{kind:int,value:1}");
 const row=parse('@table(__proto__:int,constructor:decimal)[\n1|2\n]')[0];
 assert.equal(Object.getPrototypeOf(row),Object.prototype);
 assert.ok(Object.hasOwn(row,"__proto__"));
 assert.ok(isNativeScalar(row.__proto__));
});

test("consolidated native metadata preserves zero and rejects forged identities",()=>{
 for(const wire of ['@date("2024-02-29")','@timestamp("2024-02-29T00:00:00Z")','@int(0)','@decimal(0.00100)']){
  const v=parse(wire);assert.ok(isNativeScalar(v));assert.ok(Object.isFrozen(v));
  for(const fake of [{...v},Object.create(v),new Proxy(v,{})])assert.equal(isNativeScalar(fake),false);
  assert.deepEqual(parse(stringify(v)),v);
  if(v.kind==="date"||v.kind==="timestamp")assert.equal(stringify(v,{limits:{maxExactNumberDigits:0}}),wire);
  else assert.throws(()=>stringify(v,{limits:{maxExactNumberDigits:0}}),limit("maxExactNumberDigits"));
 }
});

test("serializer byte accounting preserves exact UTF-8 boundaries",()=>{
 for(const v of [null,true,false,["é","😀","\\","\ud800"],{label:"漢字",items:[parse("@int(123)"),parse('@date("2024-02-29")')]}]){
  const wire=stringify(v),bytes=Buffer.byteLength(wire);
  assert.equal(stringify(v,{limits:{maxOutputBytes:bytes}}),wire);
  assert.throws(()=>stringify(v,{limits:{maxOutputBytes:bytes-1}}),limit("maxOutputBytes"));
  assert.deepEqual(parse(wire),v);
 }
});
