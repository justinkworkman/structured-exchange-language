import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify} from "../dist/index.js";
test("short header candidate",()=>{
 const v=[{a:"@table(",b:[{id:1}]}];
 const s=stringify(v,true,true,true,true);
 assert.ok(s.startsWith("@("));
 assert.deepEqual(parse(s,true),v);
 assert.throws(()=>parse(s),SyntaxError);
 assert.deepEqual(parse(stringify(v),true),v);
 for(const bad of ["@()[1]","@(a,a)[]","@(a,b)[1]","@(a)[1 2]"])assert.throws(()=>parse(bad,true),SyntaxError);
});
