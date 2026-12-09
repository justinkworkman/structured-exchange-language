import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
const cli=fileURLToPath(new URL("../bin/sxl.mjs",import.meta.url));
test("CLI rejects oversized raw input before parsing",()=>{
 const dir=mkdtempSync(join(tmpdir(),"sxl-limit-"));
 try{
  const file=join(dir,"large.sxl");
  const input=Buffer.alloc(16777217,32);
  writeFileSync(file,input);
  for(const args of [[file],["-"]]){
   const p=spawnSync(process.execPath,[cli,"validate",...args],{input:args[0]==="-"?input:undefined,encoding:"utf8",timeout:30000});
   assert.equal(p.status,1,p.stderr);
   assert.match(p.stderr,/maxInputBytes/);
   assert.equal(p.stdout,"");
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
