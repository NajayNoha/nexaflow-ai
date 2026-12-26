// Local integration test. Uses an ephemeral owner and the existing demo account as a second reader.
const {readFileSync}=require("node:fs");
const {parseEnv}=require("node:util");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const {chromium,request}=require("../web/node_modules/playwright");
const assert=require("node:assert/strict");
const baseURL="http://127.0.0.1:3000";
const cfg=parseEnv(readFileSync("web/.env.local","utf8"));
const url=cfg.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url));
const auth={persistSession:false,autoRefreshToken:false};
const db=createClient(url,cfg.SUPABASE_SECRET_KEY,{auth});
const other=createClient(url,cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth});
const demo=parseEnv(readFileSync(".env.demo","utf8"));
async function verify(){
 const mode=process.argv.includes("--ollama")?"live":"fixture";
 const health=await (await fetch(baseURL+"/api/health")).json();
 assert.deepEqual(health.documents,{ai:mode,workflow:"direct"});
 if(mode==="live")assert.match(health.localModel,/^qwen3:/);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 const stranger=await request.newContext({baseURL,timeout:50000});
 const account={email:"invoice-"+crypto.randomUUID()+"@example.test",password:crypto.randomUUID()};
 const {data:{user}}=await db.auth.admin.createUser({...account,email_confirm:true});
 assert.ok(user);
 try{
  const page=await browser.newPage({baseURL});
  page.setDefaultTimeout(40000);
  const api=page.request;
  for(const [agent,data] of [[api,account],[stranger,demo]])assert.equal((await agent.post("/api/auth/login",{data})).status(),200);
  assert.ok(!(await other.auth.signInWithPassword(demo)).error);
  const upload=(data,mime="application/pdf")=>api.post("/api/invoices",{data,headers:{"Content-Type":mime,"X-Document-Mode":mode}});
  const pdf=name=>readFileSync("web/tests/invoices/"+name+".pdf");
  for(const [data,msg] of [[pdf("scan"),"OCR"],[pdf("eleven-pages"),"10 pages"],[Buffer.from("%PDF-1.4 invalid"),"damaged"],[Buffer.from("not PDF"),"Expected"],[Buffer.alloc(5242881),"large"]]){
   const res=await upload(data);
   assert.equal(res.status(),400);
   assert.ok((await res.json()).error.includes(msg),msg);
  }
  console.log("Scan, page cap, malformed content, signature and byte limit passed");
  await page.goto("/documents");
  await page.locator('input[type="file"]').setInputFiles("web/tests/invoices/digital.pdf");
  await page.getByRole("button",{name:"Extract invoice"}).click();
  await page.getByText(/Amounts reconcile/).waitFor();
  assert.equal(await page.getByLabel("Total",{exact:true}).inputValue(),"1440.00");
  const res=await upload(pdf("digital"));
  const {row,duplicate}=await res.json();
  assert.ok(duplicate);
  const path="/api/invoices?export="+row.id;
  assert.equal((await api.get(path)).status(),409);
  const data={id:row.id,details:{...row.details,total:"1.00"},status:"approved"};
  assert.equal((await api.patch("/api/invoices",{data})).status(),422);
  assert.equal((await stranger.patch("/api/invoices",{data})).status(),409);
  assert.deepEqual((await other.from("invoices").select("id").eq("id",row.id)).data,[]);
  await page.getByLabel("Invoice number",{exact:true}).fill("=TEST");
  await page.getByRole("button",{name:"Approve invoice"}).click();
  await page.getByText("Invoice approved.").waitFor();
  await page.reload();
  await page.getByRole("button",{name:/TEST.*approved/}).click();
  const download=page.waitForEvent("download");
  await page.getByRole("link",{name:"Export CSV"}).click();
  const contents=readFileSync(await (await download).path(),"utf8");
  assert.ok(contents.includes("'=TEST")&&contents.includes("1440.00"));
  assert.equal((await stranger.get(path)).status(),404);
  assert.equal((await api.patch("/api/invoices",{data})).status(),409);
  const result=await db.from("invoices").select("total_minor,original").eq("id",row.id).single();
  assert.equal(result.data.total_minor,144000);
  assert.equal(result.data.original.number,"PDF-104");
  console.log("PDF, duplicate, invalid approval, owner isolation, locked review, exact minor units, export passed");
  const text="Supplier: Fictional\nInvoice number: DEMO\nDate: 2026-01-02\nSubtotal: 100\nTax: 20\nCurrency: EUR\nTotal: 125";
  const pair=await Promise.all([upload(text,"text/plain"),upload(text,"text/plain")]);
  const success=pair.filter(r=>r.ok());
  assert.ok(success.length>0);
  const a=await success[0].json();
  if(success.length===2){
   const b=await success[1].json();
   assert.equal(a.row.id,b.row.id);
   assert.notEqual(a.duplicate,b.duplicate);
  }else{
   assert.equal(mode,"live");
   assert.equal(pair.find(r=>!r.ok()).status(),429);
   const replay=await (await upload(text,"text/plain")).json();
   assert.equal(replay.row.id,a.row.id);
   assert.ok(replay.duplicate);
  }
  assert.equal((await api.patch("/api/invoices",{data:{id:a.row.id,details:a.row.details,status:"rejected"}})).status(),200);
  assert.equal((await api.get("/api/invoices?export="+a.row.id)).status(),409);
  console.log("Concurrent text deduplication and rejected export passed");
 }finally{
  await browser.close();await stranger.dispose();
  const {error}=await db.auth.admin.deleteUser(user.id);
  assert.ok(!error);
 }
}
verify().catch(e=>{console.error(e.message.split("\n")[0]);process.exitCode=1});
