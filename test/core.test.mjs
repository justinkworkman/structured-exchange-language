import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,fromJSON,toJSON} from "../dist/index.js";
test("table",()=>assert.deepEqual(parse('@table(id,name)[\n1 | "A"\n2 | "B"\n]'),[{id:1,name:"A"},{id:2,name:"B"}]));
test("round trips",()=>{for(const v of [null,true,0,"a|b\n",[],{},[{},{}],{a:[{id:1},{id:2}],"weird key":false},JSON.parse('{"__proto__":1}')]) assert.deepEqual(parse(stringify(v)),v);});
test("reject malformed",()=>{for(const s of ['{a:1,a:2}','[1,]','01','1e999','@table(a,a)[1|2]','@table(a,b)[1]','@table(a)[1 2]','true false']) assert.throws(()=>parse(s),SyntaxError);});
test("JSON conversion",()=>assert.deepEqual(JSON.parse(toJSON(fromJSON('[{"a":1},{"a":2}]'))),[{a:1},{a:2}]));
