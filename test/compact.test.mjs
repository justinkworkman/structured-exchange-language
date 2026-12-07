import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify} from "../dist/index.js";
test("compact default and legacy table compatibility",()=>{
 const v=[{id:1,name:"a | b"},{id:2,name:"雪"}];
 assert.equal(stringify(v),'@table(id,name)[\n1|"a | b"\n2|"雪"\n]');
 assert.deepEqual(parse('@table(id,name)[\n1 | "a | b"\n2 | "雪"\n]'),v);
 assert.deepEqual(parse(stringify(v)),v);
 assert.deepEqual(parse(stringify(v,false)),v);
});
