import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {parse,ResourceLimitError} from "../dist/index.js";
const suite=JSON.parse(readFileSync(process.argv[2],"utf8"));
const expected=new Map(suite.valid.map(c=>[c.id,c.negativeZero?-0:c.value]));
for(const path of process.argv.slice(3)){
 const seen=new Set();
 for(const line of readFileSync(path,"utf8").trim().split("\n")){
  const c=JSON.parse(line),key=c.id+"/"+c.tables;
  assert.ok(expected.has(c.id),key);assert.equal(typeof c.tables,"boolean");assert.ok(!seen.has(key),key);seen.add(key);
  assert.deepEqual(parse(c.sxl),expected.get(c.id),path+" "+key);
 }
 assert.equal(seen.size,expected.size*2,path);
 console.log(path+": "+seen.size+" reverse semantic checks passed");
}
const large="["+Array(100001).fill("0").join(",")+"]";
assert.throws(()=>parse(large),e=>e instanceof ResourceLimitError&&e.limit==="maxArrayElements");
assert.equal(parse(large,{limits:{maxArrayElements:100001}}).length,100001);
console.log("TypeScript policy: default array limit enforced, override accepted");
