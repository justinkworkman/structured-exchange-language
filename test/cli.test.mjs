import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
const cli = (args,input="",cwd=process.cwd()) => {
  const r=spawnSync(process.execPath,[fileURLToPath(new URL("../bin/sxl.mjs",import.meta.url)),...args],{input,encoding:"utf8",cwd});
  assert.ifError(r.error); return r;
};
test("CLI conversion and formatting",()=>{
  for(const [args,input,expected] of [
    [["from-json"],'[{"id":1,"name":"Alice"}]',"@table(id,name)[\n1|Alice\n]\n"],
    [["from-json","--no-tables"],'[{"id":1}]',"[{id:1}]\n"],
    [["format"],' { name : "Alice" } ',"{name:Alice}\n"],
    [["format","--no-tables"],"@table(id)[\n1\n]","[{id:1}]\n"],
    [["to-json","-"],"{name:Alice}",'{"name":"Alice"}\n'],
    [["to-json","--pretty"],"{name:Alice}",'{\n  "name": "Alice"\n}\n'],
    [["validate"],"true",""],
    [["validate"],"\uFEFF{a:1}",""]
  ]) {const r=cli(args,input);assert.equal(r.status,0,r.stderr);assert.equal(r.stdout,expected);assert.equal(r.stderr,"");}
});
test("CLI errors and usage",()=>{
  for(const [args,input,status] of [
    [["validate"],"{a:1,\nb:} ",1],
    [["from-json"],"{bad}",1],
    [["from-json"],"1e999",1],
    [["validate"],"",1],
    [["validate"],Buffer.from([0xff]),1],
    [["validate","--pretty"],"",2],
    [["format","a","b"],"",2],
    [["unknown"],"",2],
    [[], "",2]
  ]) {const r=cli(args,input);assert.equal(r.status,status,r.stderr);assert.equal(r.stdout,"");assert.ok(r.stderr);}
  assert.match(cli(["validate"],"{a:1,\nb:}").stderr,/<stdin>:2:3:/);
  assert.match(cli(["--help"]).stdout,/Usage:/);
  assert.equal(cli(["--version"]).stdout.trim(),JSON.parse(readFileSync(new URL("../package.json",import.meta.url))).version);
});
test("CLI files are not overwritten",()=>{
  const dir=mkdtempSync(join(tmpdir(),"sxl cli "));
  try {
    const file=join(dir,"data file.sxl");writeFileSync(file,"{a: 1}");
    assert.equal(cli(["format",file]).stdout,"{a:1}\n");
    assert.equal(readFileSync(file,"utf8"),"{a: 1}");
    assert.equal(cli(["validate",join(dir,"missing")]).status,1);
    writeFileSync(join(dir,"-data"),"true");
    assert.equal(cli(["validate","--","-data"],"",dir).status,0);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
