import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {run} from "../benchmarks/reproducible-evaluation.mjs";
test("resume requires identical manifest and explicit opt-in",()=>{
 const dir=mkdtempSync(join(tmpdir(),"sxl-resume-"));
 const args={models:["a/b"],repeats:1,seed:42,budget:2,execute:false,dir};
 try{
  run(args);
  assert.throws(()=>run(args),/manifest mismatch/);
  run({...args,resume:true});
  assert.throws(()=>run({...args,resume:true,budget:3}),/manifest mismatch/);
  assert.throws(()=>run({...args,resume:true,limit:0}),/cell limit/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
