import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify} from "../dist/index.js";
test("compact delimiter experiment preserves data and default output",()=>{
 const v=[{id:1,name:"a | b"},{id:2,name:"雪"}];
 assert.equal(stringify(v),'@table(id,name)[\n1 | "a | b"\n2 | "雪"\n]');
 assert.equal(stringify(v,true,true),'@table(id,name)[\n1|"a | b"\n2|"雪"\n]');
 assert.deepEqual(parse(stringify(v,true,true)),v);
 assert.equal(stringify(v,false,true),stringify(v,false));
});
