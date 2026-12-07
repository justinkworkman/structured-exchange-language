import test from "node:test";
import assert from "node:assert/strict";
import {parse} from "../dist/index.js";
test("numeric lexical fidelity",()=>{
 for(const s of ["-0","0","1e-324","-1e-324","1.7976931348623157e308","9007199254740993","1E+3","-0.25"])assert.ok(Object.is(parse(s),JSON.parse(s)),s);
 for(const s of ["1e309","01","1.","1e+","--1","+1","0x10"])assert.throws(()=>parse(s),SyntaxError);
});
test("quoted scanner preserves JSON escapes and Unicode",()=>{
 for(const v of ["","雪","😀","\\","\n","\u0000","\ud800",'"',"a/b"])assert.equal(parse(JSON.stringify(v)),v);
 for(const s of ['"\\q"','"\\u12"','"unterminated','"\n"'])assert.throws(()=>parse(s),SyntaxError);
});
test("row separators remain LF based",()=>{
 assert.deepEqual(parse("@table(a)[1\r\n2]"),[{a:1},{a:2}]);
 assert.throws(()=>parse("@table(a)[1\r2]"),SyntaxError);
});
