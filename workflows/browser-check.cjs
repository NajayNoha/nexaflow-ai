// Use only the generated local synthetic account against the running local server.
const {chromium}=require("../web/node_modules/playwright");
const {parseEnv}=require("node:util");
const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
async function check(){
 const baseURL="http://127.0.0.1:3000";
 const health=await (await fetch(baseURL+"/api/health")).json();
 const mode=process.argv.includes("--ollama")?"live":"fixture";
 assert.equal(health.ai,mode);
 if(mode==="live")assert.match(health.localModel,/^qwen3:/);
 assert.equal(health.workflow,"n8n");
 const {email,password}=parseEnv(readFileSync(".env.demo","utf8"));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({baseURL,viewport:{width:390,height:844}});
  await page.goto("/login");
  await page.getByLabel("Email",{exact:true}).fill(email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in"}).click();
  await page.waitForURL(baseURL+"/");
  await page.goto("/support");
  const title="Checkout outage "+crypto.randomUUID().slice(0,6);
  await page.getByLabel("Synthetic example").selectOption("1");
  await page.getByLabel("Subject").fill(title);
  await page.getByRole("button",{name:"Triage ticket"}).click();
  await page.getByText(/Escalation required/).waitFor();
  await page.getByText(new RegExp(mode.toUpperCase()+" · N8N · needs review")).waitFor();
  await page.getByLabel("Reply draft").fill("Synthetic escalation review.");
  await page.getByRole("button",{name:"Approve draft"}).click();
  await page.getByText(new RegExp(mode.toUpperCase()+" · N8N · approved")).waitFor();
  await page.reload();
  await page.getByRole("button",{name:new RegExp(title)}).click();
  assert.equal(await page.getByLabel("Reply draft").inputValue(),"Synthetic escalation review.");
  assert.ok(await page.getByLabel("Reply draft").isEditable()===false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("Signed-in mobile triage, approval, persistence and width passed");
 }finally{await browser.close();}
}
check().catch(e=>{console.error(e.message.split("\n")[0]);process.exitCode=1});
