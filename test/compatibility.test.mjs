import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,stringify,canonicalize,ResourceLimitError} from '../dist/index.js';

test('metadata-like keys remain ordinary data',()=>{
 const value=parse('{version:"9.9",specVersion:"0.2",profile:unknown,requiredProfiles:[future],type:date}');
 assert.deepEqual(value,{version:'9.9',specVersion:'0.2',profile:'unknown',requiredProfiles:['future'],type:'date'});
 assert.deepEqual(parse(stringify(value)),value);
});
test('core does not auto-detect or accept future directives',()=>{
 for(const source of ['@version("0.2"){id:1}','@schema(x){id:1}','@ref(x)','@table(id)[1] @version("0.2")']) assert.throws(()=>parse(source),SyntaxError,source);
});
test('approved native directives are Core data, not version negotiation',()=>{
 const source='@date("2026-12-10")';
 const value=parse(source);
 assert.equal(stringify(value),source);
 assert.throws(()=>canonicalize(value),TypeError);
 assert.equal(canonicalize(value,{profile:"sxl-core-0.3-canonical-1"}),source);
});
test('canonical text remains ordinary core data with stable bytes',()=>{
 const value=parse('@table(z,a)[1|2]');
 assert.equal(canonicalize(value),'[{a:2,z:1}]');
 assert.deepEqual(parse(canonicalize(value)),value);
 assert.equal(canonicalize(parse('-0')),'-0');
 assert.equal(canonicalize(parse('{version:"9.9",profile:unknown}')),'{profile:unknown,version:"9.9"}');
});
test('resource rejection does not trigger alternate parsing',()=>{
 assert.throws(()=>parse('[1,2]',{limits:{maxArrayElements:1}}),ResourceLimitError);
 assert.deepEqual(parse('[1,2]',{limits:{maxArrayElements:2}}),[1,2]);
});

test('stable profile identifiers and historical canonical equality',()=>{
 const v=parse('{z:[-0,1],a:Ready}');
 assert.equal(canonicalize(v,{profile:'sxl-core-0.3-canonical-1'}),canonicalize(v,{profile:'sxl-core-0.2-canonical-1'}));
 for(const profile of ['native-types-draft-1','unknown'])assert.throws(()=>canonicalize(v,{profile}),TypeError);
});
