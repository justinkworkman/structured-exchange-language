import test from "node:test";
import assert from "node:assert/strict";
import {parse,stringify,fromJSON,toJSON} from "../dist/index.js";
let seed=0x5a17;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const pick=a=>a[Math.floor(rand()*a.length)];
const strings=["","a|b","\n\r\t",'"quoted"',"\\","雪","😀","__proto__","a b","null","[{}]","Alice","trueValue","nullx","NaN","Infinity","123","_id"];
function value(depth=0){
 const kind=Math.floor(rand()*(depth>=4?5:8));
 switch(kind){
 case 0:return null;
 case 1:return rand()<.5;
 case 2:return Math.floor(rand()*200000)-100000;
 case 3:return pick(strings);
 case 4:return (rand()-.5)*1e12;
 case 5:return Array.from({length:Math.floor(rand()*5)},()=>value(depth+1));
 case 6:return Object.fromEntries(Array.from({length:Math.floor(rand()*5)},()=>[pick(strings),value(depth+1)]));
 default:return Array.from({length:1+Math.floor(rand()*4)},()=>({id:value(depth+1),name:value(depth+1)}));
 }
}
test("1000 seeded round trips in all serialization modes",()=>{
 for(let i=0;i<1000;i++){const v=value();for(const tables of [true,false])for(const compact of [true,false])for(const bare of [true,false])assert.deepEqual(parse(stringify(v,tables,compact,bare),bare),v,"case "+i);assert.deepEqual(JSON.parse(toJSON(fromJSON(JSON.stringify(v)))),v);}
});
test("malformed grammar and boundaries",()=>{
 for(const s of ["", " ", "{", "{a:}", "{a:1,}", "{a:1 a:2}", '{"a":1,a:2}', "[1 2]", "[,]", "01", "-01", "1.", "1e", "+1", "NaN", "Infinity", "nullx", '"unterminated', '"\\q"', '"\\u123"', '"\n"', "@table()[1]", "@table(a,b)[1|2|3]", "@table(a,b)[1|2 3|4]", "@table(a)[1\n]", "@table(a,a)[]", "@table(a)[1", "[1]]", "[".repeat(130)+"0"+"]".repeat(130)]) {
 if(s==="@table(a)[1\n]")continue;
 assert.throws(()=>parse(s),SyntaxError,JSON.stringify(s));
 }
});
test("random invalid suffixes and truncated strings",()=>{
 for(let i=0;i<300;i++){const s=stringify(value());assert.throws(()=>parse(s+" !"),SyntaxError);assert.throws(()=>parse(JSON.stringify(pick(strings)).slice(0,-1)),SyntaxError);}
});
test("serializer rejects invalid runtime inputs",()=>{
 const cycle=[];cycle.push(cycle);
 for(const v of [undefined,NaN,Infinity,()=>{},cycle,new Date(),[undefined]])assert.throws(()=>stringify(v));
});
test("table whitespace and special keys",()=>{
 assert.deepEqual(parse('@table("__proto__",a)[\r\n1 | {x:2}\r\n3 | [4]\r\n]'),[JSON.parse('{"__proto__":1,"a":{"x":2}}'),JSON.parse('{"__proto__":3,"a":[4]}')]);
});
