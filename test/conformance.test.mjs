import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parse,stringify,fromJSON,toJSON} from "../dist/index.js";
const suite=JSON.parse(readFileSync(new URL("../conformance/core-0.2.json",import.meta.url),"utf8"));
test("conformance manifest",()=>{
 assert.equal(suite.formatVersion,1);
 assert.equal(suite.specVersion,"0.2");
 assert.ok(suite.valid.length && suite.invalid.length);
 const ids=new Set();
 for(const c of [...suite.valid,...suite.invalid]){
  assert.match(c.id,/^[a-z0-9-]+$/);
  assert.equal(typeof c.sxl,"string");
  assert.ok(!ids.has(c.id),c.id);ids.add(c.id);
 }
});
for(const c of suite.valid)test("conformance valid: "+c.id,()=>{
 const expected=c.negativeZero?-0:c.value;
 const actual=parse(c.sxl);
 assert.deepEqual(actual,expected);
 assert.deepEqual(parse(stringify(actual,false)),expected);
 assert.deepEqual(parse(stringify(actual)),expected);
 assert.deepEqual(JSON.parse(toJSON(c.sxl)),c.value);
 assert.deepEqual(parse(fromJSON(JSON.stringify(c.value))),c.value);
});
for(const c of suite.invalid)test("conformance invalid: "+c.id,()=>{
 assert.throws(()=>parse(c.sxl),SyntaxError);
 assert.throws(()=>toJSON(c.sxl),SyntaxError);
});
