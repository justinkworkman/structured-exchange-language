import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,ResourceLimitError} from "../dist/index.js";
const check=(fn,k)=>assert.throws(fn,e=>e instanceof ResourceLimitError&&e.limit===k);
test("parse resource boundaries",()=>{
 for(const [s,k,n] of [['"é"','maxInputBytes',4],['"abc"','maxStringLength',3],['abc','maxStringLength',3],['[1,2]','maxArrayElements',2],['{a:1,b:2}','maxObjectMembers',2],['@table(a,b)[1|2]','maxTableColumns',2],['@table(a)[1\n2]','maxTableRows',2],['@table(a)[1]','maxNodes',3],['[1]','maxDepth',1]]){
  parse(s,{limits:{[k]:n}});check(()=>parse(s,{limits:{[k]:n-1}}),k);
 }
});
test("serializer boundaries and legacy options",()=>{
 assert.equal(stringify([{a:1}],false),'[{a:1}]');
 assert.equal(stringify("é",{limits:{maxOutputBytes:4}}),'"é"');
 check(()=>stringify("é",{limits:{maxOutputBytes:3}}),"maxOutputBytes");
 check(()=>stringify([{a:1}],{limits:{maxNodes:2}}),"maxNodes");
 check(()=>stringify([1,2],{limits:{maxArrayElements:1}}),"maxArrayElements");
 check(()=>stringify({a:1,b:2},{limits:{maxObjectMembers:1}}),"maxObjectMembers");
 check(()=>stringify([{a:1,b:2}],{limits:{maxTableColumns:1}}),"maxTableColumns");
 check(()=>stringify([{a:1},{a:2}],{limits:{maxTableRows:1}}),"maxTableRows");
 check(()=>stringify("abc",{limits:{maxStringLength:2}}),"maxStringLength");
 assert.throws(()=>parse("null",{limits:{maxDepth:129}}),TypeError);
 assert.throws(()=>parse("null",{limits:{maxNodes:-1}}),TypeError);
 assert.throws(()=>parse("["),SyntaxError);
});
