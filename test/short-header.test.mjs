import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify} from "../dist/index.js";
test("rejected short header is not core syntax",()=>{
 assert.throws(()=>parse("@(a)[1]"),SyntaxError);
 assert.equal(stringify([{a:1}]),"@table(a)[\n1\n]");
});
