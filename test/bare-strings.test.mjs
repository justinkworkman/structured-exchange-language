import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,toJSON} from "../dist/index.js";
test("maximal identifiers and typed literals",()=>{
 assert.deepEqual(parse("[Alice,trueValue,nullx,falsehood,true,false,null,_id,TRUE]"),["Alice","trueValue","nullx","falsehood",true,false,null,"_id","TRUE"]);
 assert.deepEqual(parse("{name:Alice,rows:@table(id,name)[1|Bob\n2|Eve]}"),{name:"Alice",rows:[{id:1,name:"Bob"},{id:2,name:"Eve"}]});
 assert.equal(toJSON("Alice"),'"Alice"');
});
test("quoted fallback and condensed default",()=>{
 for(const v of ["true","false","null","NaN","Infinity","123","1e3","-0","a b","a-b","雪","😀","","a|b","a\n","a\\b"]){
  assert.equal(stringify(v),JSON.stringify(v));
  assert.equal(parse(stringify(v)),v);
 }
 assert.equal(stringify("Alice"),"Alice");
 assert.equal(parse("Alice"),"Alice");
 assert.equal(parse("nullx"),"nullx");
});
test("malformed values remain rejected",()=>{
 for(const s of ["NaN","Infinity","-Infinity","01","1e","123abc","Alice Bob","Alice-Bob","[Alice Bob]","@table(a)[Alice Bob]","@table(a,b)[Alice|]","{a:Alice,b:}","雪","Alice!"])assert.throws(()=>parse(s),SyntaxError,s);
 assert.deepEqual(parse('{__proto__:Alice}'),JSON.parse('{"__proto__":"Alice"}'));
});
