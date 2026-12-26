// Synthetic integration check. Local services only. Use --ollama to exercise the local model.
const fs=require("node:fs"),{parseEnv}=require("node:util");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const {request}=require("../web/node_modules/playwright");
const {randomUUID,createHash}=require("node:crypto");
const assert=require("node:assert/strict");
const cfg=parseEnv(fs.readFileSync("web/.env.local","utf8"));
const creds=parseEnv(fs.readFileSync(".env.demo","utf8"));
const url=cfg.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url));
const auth={persistSession:false,autoRefreshToken:false};
const db=createClient(url,cfg.SUPABASE_SECRET_KEY,{auth});
const other=createClient(url,cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth});
const baseURL="http://127.0.0.1:3000";
const tag=randomUUID().slice(0,8);
async function verify(){
 const api=await request.newContext({baseURL,timeout:50000});
 const mode=process.argv.includes("--ollama")?"live":"fixture";
 const health=await (await api.get("/api/health")).json();
 assert.equal(health.ai,mode);assert.equal(health.workflow,"n8n");
 if(mode==="live")assert.match(health.localModel,/^qwen3:/);
 const login=await api.post("/api/auth/login",{data:creds});
 assert.equal(login.status(),200,"Local login");
 const second={email:"isolation-"+tag+"@example.test",password:randomUUID()};
 const {data:{user}}=await db.auth.admin.createUser({...second,email_confirm:true});
 assert.ok(user);
 try{
  assert.ok(!(await other.auth.signInWithPassword(second)).error);
  const stranger=await request.newContext({baseURL});
  assert.equal((await stranger.post("/api/auth/login",{data:second})).status(),200);
  for(const urgent of [false,true]){
   const input={subject:(urgent?"Checkout outage ":"Delivery timing ")+tag,message:urgent?"Checkout down for all customers.":"When will my parcel arrive?"};
   const data={input,mode:mode,workflow:"n8n"};
   const response=await api.post("/api/support",{data});
   if(!response.ok())throw Error("Ticket "+response.status()+" "+(await response.json()).error);
   const row=await response.json();
   assert.equal(!!row.result.escalation,urgent);
   assert.equal((await (await api.post("/api/support",{data})).json()).id,row.id);
   const job=await db.from("workflow_jobs").select("branch,status").eq("id",row.id).single();
   assert.equal(job.data?.branch,urgent?"review":"normal");
   assert.deepEqual((await other.from("workflow_jobs").select("id").eq("id",row.id)).data,[]);
   const review={id:row.id,draft:"Synthetic reply for review.",decision:"approved"};
   assert.equal((await stranger.patch("/api/support",{data:review})).status(),409);
   assert.equal((await api.patch("/api/support",{data:review})).status(),200);
   assert.equal((await api.patch("/api/support",{data:review})).status(),409);
   console.log("Support",job.data.branch,row.id,"review and isolation passed");
  }
  for(const fit of [true,false]){
   const input={company:"Test "+tag,sector:fit?"Construction":"Retail",city:"Agadir",website:"",
    observations:fit?"Missing quote form on mobile.":"Lists three local offices.",service:"Web redesign",contact:""};
   const data={module:"sales",input,idempotency_key:createHash("sha256").update(JSON.stringify(input)).digest("hex")};
   const options={data,headers:{"X-Workflow":"n8n","X-Sales-Mode":mode}};
   const response=await api.post("/api/runs",options);
   if(!response.ok())throw Error("Sales "+response.status()+" "+(await response.json()).error);
   const {run}=await response.json();
   assert.equal(run.workflow_mode,"n8n");
   assert.equal((await (await api.post("/api/runs",options)).json()).duplicate,true);
   const job=await db.from("workflow_jobs").select("branch").eq("id",run.id).single();
   assert.equal(job.data?.branch,fit?"review":"normal");
   assert.deepEqual((await other.from("automation_runs").select("id").eq("id",run.id)).data,[]);
   assert.equal((await stranger.get("/api/runs/"+run.id)).status(),404);
   const review={decision:"approved",email_subject:"Reviewed",email_draft:"Bonjour",linkedin_draft:"Bonjour"};
   assert.equal((await api.post("/api/runs/"+run.id+"/review",{data:review})).status(),200);
   console.log("Sales",job.data.branch,run.id,"review and isolation passed");
  }
  const claim=i=>db.rpc("reserve_sales",{p_owner:user.id,p_key:"test"+i,p_limit:1});
  const claims=await Promise.all([claim(1),claim(2)]);
  assert.equal(claims.filter(x=>x.data==="limit").length,1);
  assert.ok((await other.rpc("reserve_sales",{p_owner:user.id,p_key:"bad",p_limit:5})).error);
  console.log("Concurrent quota and RPC restrictions passed");
  await stranger.dispose();
 }finally{
  await db.auth.admin.deleteUser(user.id);
  await api.dispose();
 }
}
verify().catch(e=>{console.error(e.message);process.exitCode=1});
