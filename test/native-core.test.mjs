import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parse,stringify,canonicalize,toJSON,fromJSON,NativeJSONError,ExactNumberLimitError} from "../dist/index.js";
const fixtures=JSON.parse(readFileSync(new URL("../conformance/core-0.3.json",import.meta.url),"utf8"));
test("native Core fixtures round trip",()=>{
 for(const f of fixtures.valid){
  const v=parse(f.sxl);
  assert.deepEqual(parse(stringify(v)),v,f.name);
  if(f.canonical)assert.equal(canonicalize(v,{profile:"sxl-core-0.3-canonical-1"}),f.canonical);
  if(f.native!==false)assert.throws(()=>canonicalize(v),TypeError);
  else assert.equal(canonicalize(v),f.canonical);
 }
 for(const f of fixtures.invalid)assert.throws(()=>parse(f.sxl),SyntaxError,f.name);
});
test("native JSON projection and limits",()=>{
 assert.throws(()=>toJSON("{a:[@int(9007199254740993)]}"),e=>e instanceof NativeJSONError&&e.location==="/a/0");
 assert.equal(toJSON("{a:@decimal(1.20)}",{native:"string"}),'{"a":"1.2"}');
 assert.equal(parse(fromJSON('"@int(1)"')),"@int(1)");
 assert.throws(()=>parse("@array(int)[123]",{limits:{maxExactNumberDigits:2}}),ExactNumberLimitError);
 assert.deepEqual(parse("@array(date?)[]"),[]);
 assert.deepEqual(parse("@table(id:int)[]"),[]);
});
