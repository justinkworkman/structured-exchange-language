import {test} from "node:test";
import assert from "node:assert/strict";
import {canonicalize,parse,stringify,ResourceLimitError} from "../dist/index.js";
test("canonical order, table expansion and idempotence",()=>{
 const a=parse('@table(z,a)[1|2\n3|4]');
 const b=parse('[{a:2,z:1},{z:3,a:4}]');
 const expected='[{a:2,z:1},{a:4,z:3}]';
 assert.equal(canonicalize(a),expected);
 assert.equal(canonicalize(b),expected);
 assert.equal(canonicalize(parse(expected)),expected);
 assert.match(stringify(a),/^@table/);
 assert.equal(canonicalize(parse('{"2":2,"10":10,a:{z:1,b:2}}')),'{"10":10,"2":2,a:{b:2,z:1}}');
});
test("canonical scalar and Unicode rules",()=>{
 for(const [v,s] of [[-0,"-0"],[1e21,"1e+21"],[1e-7,"1e-7"],[Number.MIN_VALUE,"5e-324"],[Number.MAX_VALUE,"1.7976931348623157e+308"],["true",'"true"'],["abc","abc"],["\ud800",'"\\ud800"'],["é",'"é"']]){
  assert.equal(canonicalize(v),s);
  assert.deepEqual(parse(s),v);
 }
 assert.notEqual(canonicalize("é"),canonicalize("e\u0301"));
 assert.equal(canonicalize(Object.fromEntries([["\ue000",1],["😀",2]])),'{"😀":2,"\ue000":1}');
});
test("canonical resource and invalid value checks",()=>{
 assert.throws(()=>canonicalize({a:1},{limits:{maxOutputBytes:4}}),ResourceLimitError);
 assert.equal(canonicalize({a:1},{limits:{maxOutputBytes:5}}),"{a:1}");
 assert.throws(()=>canonicalize([1,2],{limits:{maxNodes:2}}),ResourceLimitError);
 assert.throws(()=>canonicalize(Infinity),TypeError);
 const cycle={};cycle.self=cycle;assert.throws(()=>canonicalize(cycle),TypeError);
 assert.throws(()=>canonicalize(Array(2)),TypeError);
 assert.equal(canonicalize(parse('{__proto__:1,constructor:2}')),'{__proto__:1,constructor:2}');
});
