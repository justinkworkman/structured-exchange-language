import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {readFileSync} from "node:fs";
const root=process.cwd();
const manifest=JSON.parse(readFileSync("package.json","utf8"));
const temp=mkdtempSync(join(tmpdir(),"sxl-package-"));
const npm=(args,cwd=root)=>execFileSync("npm",args,{cwd,encoding:"utf8"});
try {
 const [pack]=JSON.parse(npm(["pack","--json","--pack-destination",temp]));
 const paths=pack.files.map(f=>f.path);
 for(const path of ["dist/index.js","dist/index.d.ts","LICENSE","README.md","spec/core.md","package.json"])assert.ok(paths.includes(path),path);
 assert.ok(paths.every(p=>["dist/index.js","dist/index.d.ts","LICENSE","README.md","spec/core.md","package.json","CHANGELOG.md"].includes(p)),paths.join(","));
 writeFileSync(join(temp,"package.json"),JSON.stringify({private:true,type:"module"}));
 npm(["install","--offline","--ignore-scripts","--no-audit","--no-fund",join(temp,pack.filename)],temp);
 const source=`import {parse,stringify,fromJSON,toJSON} from ${JSON.stringify(manifest.name)};
 import assert from "node:assert/strict";
 const v=[{id:1,status:"Ready"}];
 assert.deepEqual(parse(stringify(v)),v);
 assert.equal(stringify(v),"@table(id,status)[\\n1|Ready\\n]");
 assert.deepEqual(JSON.parse(toJSON(fromJSON(JSON.stringify(v)))),v);`;
 writeFileSync(join(temp,"consumer.mjs"),source);
 execFileSync(process.execPath,[join(temp,"consumer.mjs")],{stdio:"inherit"});
 writeFileSync(join(temp,"consumer.ts"),`import {parse,stringify,type Value} from ${JSON.stringify(manifest.name)}; const v: Value=parse("Ready"); stringify(v);`);
 execFileSync(process.execPath,[resolve(root,"node_modules/typescript/bin/tsc"),"--noEmit","--strict","--target","ES2022","--module","NodeNext",join(temp,"consumer.ts")],{cwd:temp,stdio:"inherit"});
 console.log("Packed ESM and TypeScript consumer checks passed");
} finally {rmSync(temp,{recursive:true,force:true});}
