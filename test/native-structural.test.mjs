import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,canonicalize,ResourceLimitError} from "../dist/index.js";
const profile={profile:"sxl-core-0.3-canonical-1"};
test("typed arrays use exact byte savings and inline ties",()=>{
 const v=parse("[@decimal(12.5),@decimal(18.99),@decimal(24.75)]");
 assert.equal(stringify(v),"@array(decimal)[12.5,18.99,24.75]");
 assert.deepEqual(parse(stringify(v)),v);
 assert.equal(stringify(v,{structural:false}),"[@decimal(12.5),@decimal(18.99),@decimal(24.75)]");
 assert.equal(stringify(parse("[@int(1)]")),"[@int(1)]");
 assert.equal(stringify(parse("[@int(1),null,@int(2)]")),"[@int(1),null,@int(2)]");
 assert.equal(stringify(parse("[@int(1),null,@int(2),@int(3)]")),"@array(int?)[1,null,2,3]");
 for(const source of ["[]","[null,null]","[@int(1),@decimal(2)]","[@int(1),2]"]){
  assert.equal(stringify(parse(source)),source);
 }
 assert.equal(canonicalize(parse(stringify(v)),profile),canonicalize(v,profile));
});
test("typed table columns preserve mixed and all-null columns",()=>{
 const v=parse('@table("é",id:int,cost:decimal?,mixed,empty)[\nA|1|1.20|@int(1)|null\nB|2|null|@decimal(2)|null\nC|3|3.40|3|null\n]');
 const encoded=stringify(v);
 assert.equal(encoded,'@table("é",id:int,cost:decimal?,mixed,empty)[\nA|1|1.2|@int(1)|null\nB|2|null|@decimal(2)|null\nC|3|3.4|3|null\n]');
 assert.deepEqual(parse(encoded),v);
 assert.ok(Buffer.byteLength(encoded)<Buffer.byteLength(stringify(v,{structural:false})));
 assert.equal(canonicalize(parse(encoded),profile),canonicalize(v,profile));
 assert.ok(stringify(v,{tables:false}).startsWith("[{"));
});
test("structural output retains node and output budgets",()=>{
 const v=parse("@array(int)[1,2,3]");
 const encoded=stringify(v);
 assert.equal(stringify(v,{limits:{maxOutputBytes:Buffer.byteLength(encoded)}}),encoded);
 assert.throws(()=>stringify(v,{limits:{maxOutputBytes:Buffer.byteLength(encoded)-1}}),ResourceLimitError);
 assert.throws(()=>stringify(v,{limits:{maxNodes:3}}),ResourceLimitError);
});
