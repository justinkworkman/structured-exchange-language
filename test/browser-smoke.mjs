import {chromium,firefox,webkit} from "playwright";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=resolve(process.argv[2]||".");
const html=await readFile(new URL("./browser.html",import.meta.url));
const js=await readFile(resolve(root,"dist/index.js"));
const server=createServer((req,res)=>{
 if(req.url==="/"){res.setHeader("Content-Type","text/html; charset=utf-8");res.end(html)}
 else if(req.url==="/dist/index.js"){res.setHeader("Content-Type","text/javascript; charset=utf-8");res.end(js)}
 else {res.statusCode=404;res.end()}
});
await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok)});
try {
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try {
   const page=await browser.newPage();
   await page.goto("http://127.0.0.1:"+server.address().port);
   await page.waitForFunction(()=>document.body.dataset.result!=="pending");
   const result=await page.locator("body").getAttribute("data-result");
   if(result!=="pass")throw Error(name+": "+await page.locator("body").innerText());
   console.log(name+" browser smoke passed");
  } finally {await browser.close()}
 }
} finally {await new Promise(ok=>server.close(ok))}
