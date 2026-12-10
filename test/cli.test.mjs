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

test("CLI native JSON conversion is strict unless explicitly projected",()=>{
 const cases=[['@date("2024-02-29")',"2024-02-29"],['@timestamp("2024-01-01T00:00:00.123400000+01:00")',"2023-12-31T23:00:00.1234Z"],["@int(9007199254740993)","9007199254740993"],["@decimal(-0.0100)","-0.01"]];
 for(const [wire,payload] of cases){
  const rejected=cli(["to-json"],wire);assert.equal(rejected.status,1);assert.equal(rejected.stdout,"");assert.match(rejected.stderr,/Native scalar cannot be projected/);
  const projected=cli(["to-json","--native-as-string"],wire);assert.equal(projected.status,0,projected.stderr);assert.equal(projected.stdout,JSON.stringify(payload)+"\n");
 }
 const nested='{"a/b~c":@array(int?)[1,null,2]}';
 const rejected=cli(["to-json","--pretty"],nested);assert.equal(rejected.status,1);assert.equal(rejected.stdout,"");assert.ok(rejected.stderr.includes("/a~1b~0c/0"));
 const projected=cli(["to-json","--native-as-string","--pretty"],nested);assert.equal(projected.status,0,projected.stderr);assert.equal(projected.stdout,JSON.stringify({"a/b~c":["1",null,"2"]},null,2)+"\n");
 const table=cli(["to-json","--native-as-string"],"@table(id:int,label)[1|Ready]");assert.equal(table.status,0,table.stderr);assert.deepEqual(JSON.parse(table.stdout),[{id:"1",label:"Ready"}]);
 assert.equal(cli(["validate","--native-as-string"],"true").status,2);
 assert.equal(cli(["from-json"],JSON.stringify("@int(1)")).stdout,JSON.stringify("@int(1)")+"\n");
});
