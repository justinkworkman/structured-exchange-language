import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseNativeScalar,nativeInline,nativePayload,isNativeScalar,ExactNumberLimitError,parse,stringify,canonicalize} from "../dist/index.js";
const fixtures=JSON.parse(readFileSync(new URL("../conformance/native-types-draft-1.json",import.meta.url),"utf8"));
test("draft scalar fixtures",()=>{
 for(const f of fixtures.valid.filter(f=>f.kind)){
   const payload=f.sxl.slice(f.sxl.indexOf("(")+1,-1);
   const v=parseNativeScalar(f.kind,payload.startsWith('"')?JSON.parse(payload):payload);
   assert.equal(nativeInline(v),f.canonical,f.name);
   assert.ok(Object.isFrozen(v));
   assert.throws(()=>parse(f.sxl),SyntaxError);
   assert.throws(()=>stringify(v),TypeError);
   assert.throws(()=>canonicalize(v),TypeError);
 }
 for(const f of fixtures.invalid.filter(f=>/^@(date|timestamp|int|decimal)\(/.test(f.sxl))){
   const [kind,payload]=[f.sxl.slice(1,f.sxl.indexOf("(")),f.sxl.slice(f.sxl.indexOf("(")+1,-1)];
   assert.throws(()=>parseNativeScalar(kind,payload.startsWith('"')?JSON.parse(payload):payload),SyntaxError,f.name);
 }
});
test("calendar boundaries and exact digits",()=>{
 assert.equal(nativePayload(parseNativeScalar("timestamp","2000-03-01T00:00:00.000000001+01:00")),"2000-02-29T23:00:00.000000001Z");
 assert.throws(()=>parseNativeScalar("date","1900-02-29"),SyntaxError);
 assert.throws(()=>parseNativeScalar("timestamp","0001-01-01T00:00:00+00:01"),SyntaxError);
 assert.throws(()=>parseNativeScalar("timestamp","9999-12-31T23:59:59-00:01"),SyntaxError);
 assert.equal(nativePayload(parseNativeScalar("decimal","-0.001200")),"-0.0012");
 assert.equal(nativePayload(parseNativeScalar("int","9".repeat(4096))),"9".repeat(4096));
 assert.throws(()=>parseNativeScalar("decimal","0.000",3),ExactNumberLimitError);
 assert.throws(()=>parseNativeScalar("int","9".repeat(4097)),ExactNumberLimitError);
 assert.throws(()=>parseNativeScalar("int","1",-1),TypeError);
 assert.equal(isNativeScalar({kind:"date",year:2024,month:1,day:1}),false);
});
