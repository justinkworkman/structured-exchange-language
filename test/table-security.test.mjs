import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify} from "../dist/index.js";
const wrap=(s,n)=>"[".repeat(n)+s+"]".repeat(n);
test("table depth matches expanded records",()=>{
 for(const n of [126,127]){
  const table=wrap("@table(a)[1]",n), plain=wrap("[{a:1}]",n);
  if(n===126) assert.deepEqual(parse(table),parse(plain));
  else for(const s of [table,plain]) assert.throws(()=>parse(s),SyntaxError);
 }
 let v=[{a:1}]; for(let i=0;i<127;i++)v=[v];
 for(const mode of [true,false])assert.throws(()=>stringify(v,mode),RangeError);
});
test("table rows cannot bypass object validation",()=>{
 class Row { constructor(){this.a=1;} }
 for(const mode of [true,false]){
  assert.throws(()=>stringify([new Row()],mode),TypeError);
  const sparse=[{a:1},,{a:2}];assert.throws(()=>stringify(sparse,mode),TypeError);
  const row={a:null};row.a=row;assert.throws(()=>stringify([row],mode),TypeError);
 }
});
