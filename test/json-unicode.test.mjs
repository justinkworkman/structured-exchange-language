import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fromJSON,parse,canonicalize} from "../dist/index.js";
const fixtures=JSON.parse(readFileSync(new URL("../conformance/json-unicode.json",import.meta.url),"utf8"));
test("portable JSON Unicode policy",()=>{
 for(const c of fixtures.valid) assert.deepEqual(parse(fromJSON(c.json)),JSON.parse(c.json),c.id);
 for(const c of fixtures.invalid) assert.throws(()=>fromJSON(c.json),SyntaxError,c.id);
 for(const c of ["\ud800","\udc00"]) {
  assert.throws(()=>fromJSON('"'+c+'"'),SyntaxError);
  assert.throws(()=>fromJSON('{"'+c+'":1}'),SyntaxError);
  assert.equal(parse(JSON.stringify(c)),c);
  assert.equal(canonicalize(c),JSON.stringify(c));
 }
});
