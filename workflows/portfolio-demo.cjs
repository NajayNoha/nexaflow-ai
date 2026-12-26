const fs=require("node:fs"),{parseEnv}=require("node:util");
const {chromium}=require("../web/node_modules/playwright");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const assert=require("node:assert/strict");
async function run(){
 const baseURL="http://127.0.0.1:3000";
 const health=await (await fetch(baseURL+"/api/health")).json();
 assert.ok(health.localModel==="qwen3:1.7b"&&health.ai==="live"&&health.documents.ai==="live"&&health.workflow==="n8n");
 const cfg=parseEnv(fs.readFileSync("web/.env.local","utf8"));
 assert.match(cfg.NEXT_PUBLIC_SUPABASE_URL,/^http:\/\/(localhost|127\.0\.0\.1):54321$/);
 const db=createClient(cfg.NEXT_PUBLIC_SUPABASE_URL,cfg.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const show=process.argv.includes("--show");
 const browser=await chromium.launch({headless:!show,executablePath:process.env.CHROMIUM_PATH,slowMo:show?350:0});
 const account={email:"portfolio-"+crypto.randomUUID()+"@example.test",password:crypto.randomUUID()};
 let user;
 try{
  user=(await db.auth.admin.createUser({...account,email_confirm:true})).data.user;
  assert.ok(user);
  const p=await browser.newPage({baseURL,viewport:{width:1400,height:960}});
  p.setDefaultTimeout(15000);
  assert.ok((await p.request.post("/api/auth/login",{data:account})).ok());
  const click=name=>p.getByRole("button",{name,exact:true}).click(),see=text=>p.getByText(text).first().waitFor({timeout:42000});
  const folder="docs/demo-frames";
  fs.mkdirSync(folder,{recursive:true});
  for(const mod of ["sales","support","documents","knowledge","payments","voice"]){
   if(process.argv.some(a=>a.startsWith("--only="))&&!process.argv.includes("--only="+mod))continue;
   const snap=async stage=>{
    await p.waitForTimeout(show?4000:350);
    await p.screenshot({path:folder+"/"+mod+"-"+stage+".png",fullPage:true});
   };
   try{
    await p.goto("/"+mod);
    await p.waitForLoadState("networkidle");
    if(mod==="sales"){
     await click("Load fictional example");await snap(1);await click("Qualify with Ollama");
     await p.getByLabel("Email subject").waitFor({timeout:42000});
     console.log("Subject",await p.getByLabel("Email subject").inputValue());
    }else if(mod==="support"){
     await p.getByLabel("Synthetic example").selectOption("1");await snap(1);await click("Triage ticket");await see(/Escalation required/);
    }else if(mod==="documents"){
     await p.locator('input[type="file"]').setInputFiles("web/tests/invoices/digital.pdf");await snap(1);
     await click("Extract invoice");await see(/Amounts reconcile/);await snap(2);
     await click("Approve invoice");await see("Invoice approved.");
     const download=p.waitForEvent("download");
     await p.getByRole("link",{name:"Export CSV"}).click();
     assert.ok(fs.readFileSync(await (await download).path(),"utf8").includes("1440.00"));
    }else if(mod==="knowledge"){
     await p.getByLabel("Synthetic example").selectOption("0");await snap(1);await click("Index document");
     await p.getByRole("button",{name:"Find answer"}).click({timeout:42000});
     await p.locator("summary").first().click({timeout:42000});await see(/30 days/);
    }else if(mod==="payments"){
     await snap(1);await click("Analyze event");await see("HIGH · needs review");
     console.log("Checks",await p.locator(".payment-check").allTextContents());
    }else{
     await click("Start text session");
     for(const v of ["Demo A","website","1","CONFIRM"]){
      if(v==="CONFIRM")await snap(1);
      await p.getByLabel("Your reply").fill(v);await click("Send reply");
     }
     await see(/Simulated booking saved/);
    }
    await snap(mod==="documents"?3:2);
    console.log(mod,"OK");
   }catch(e){console.error(mod,e.message.slice(0,240));process.exitCode=1;}
  }
  const {data}=await db.from("workflow_jobs").select("module,branch,status").eq("user_id",user.id);
  console.log(data);
 }finally{
  await browser.close();
  if(user)assert.ok(!(await db.auth.admin.deleteUser(user.id)).error);
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
