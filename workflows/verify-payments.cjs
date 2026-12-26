// Local synthetic checks only. The temporary owner is removed after verification.
const {readFileSync}=require("node:fs");
const {parseEnv}=require("node:util");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const {request}=require("../web/node_modules/playwright");
const assert=require("node:assert/strict");
const cfg=parseEnv(readFileSync("web/.env.local","utf8"));
const url=cfg.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url));
const auth={persistSession:false,autoRefreshToken:false};
const db=createClient(url,cfg.SUPABASE_SECRET_KEY,{auth});
const other=createClient(url,cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth});
const demo=parseEnv(readFileSync(".env.demo","utf8"));
const baseURL=process.argv.includes("--isolated")?"http://127.0.0.1:3106":"http://127.0.0.1:3000";
const path="/api/payments";
async function verify(){
 const api=await request.newContext({baseURL}),stranger=await request.newContext({baseURL});
 const account={email:"payments-"+crypto.randomUUID()+"@example.test",password:crypto.randomUUID()};
 const {data:{user}}=await db.auth.admin.createUser({...account,email_confirm:true});
 assert.ok(user,"Local test account creation failed");
 try{
  for(const [agent,data] of [[api,account],[stranger,demo]])assert.equal((await agent.post("/api/auth/login",{data})).status(),200);
  assert.ok(!(await other.auth.signInWithPassword(demo)).error);
  const event={event_id:"SIM-ABCDEFGHIJKLMNOP",timestamp:new Date().toISOString(),reference:"DEMO-****-MNOP",
   merchant_alias:"Atlas Demo",amount_minor:24900,currency:"MAD",event_type:"completed",error_category:"success",diagnostic:"Successful completion"};
  const submit=data=>api.post(path,{data});
  for(const patch of [{card:"redacted"},{diagnostic:"OTP: redacted"},{severity:"low"}])assert.equal((await submit({...event,...patch})).status(),400);
  const pair=await Promise.all([submit(event),submit(event)]);
  assert.deepEqual(pair.map(r=>r.status()).sort(),[200,201]);
  const [a,b]=await Promise.all(pair.map(r=>r.json()));
  assert.equal(a.row.id,b.row.id);assert.equal(a.row.status,"no_action");
  assert.equal((await submit({...event,amount_minor:100})).status(),409);
  const review=(agent,id,decision)=>agent.patch(path,{data:{id,decision}});
  assert.equal((await review(api,a.row.id,"escalated")).status(),409);
  assert.deepEqual((await other.from("payment_incidents").select("id").eq("id",a.row.id)).data,[]);
  console.log("Success, invalid input, concurrent replay, conflicting ID and owner isolation passed.");
  const timeout={...event,event_id:"SIM-BBCDEFGHIJKLMNOP",event_type:"failed",error_category:"timeout",diagnostic:"No callback in the event log"};
  const res=await submit(timeout);
  if(process.argv.includes("--isolated")){
   assert.equal(res.status(),503);
   console.log("Missing model failed closed. No inference claimed.");
  }else{
   assert.equal(res.status(),201);
   const {row}=await res.json();
   assert.equal(row.severity,"high");
   console.log("Local MiniLM timeout ranking passed, first check",row.first_check);
  }
  const critical={...event,event_id:"SIM-CBCDEFGHIJKLMNOP",event_type:"notification",error_category:"invalid_test_signature",diagnostic:"Fixture payload changed"};
  const {data:seed}=await db.from("payment_incidents").insert({user_id:user.id,event:critical,mode:"local",severity:"critical",first_check:1,status:"needs_review"}).select("id").single();
  assert.ok(seed);
  assert.equal((await review(stranger,seed.id,"escalated")).status(),409);
  assert.equal((await review(api,seed.id,"reviewed")).status(),422);
  assert.equal((await review(api,seed.id,"escalated")).status(),200);
  assert.equal((await review(api,seed.id,"escalated")).status(),409);
  assert.equal((await (await api.get(path)).json()).find(r=>r.id===seed.id).status,"escalated");
  console.log("Seeded critical review, foreign review denial and final-state locking passed.");
 }finally{
  await api.dispose();await stranger.dispose();
  assert.ok(!(await db.auth.admin.deleteUser(user.id)).error);
 }
}
verify().catch(e=>{console.error(e.message.split("\n")[0],e.stack.split("\n").find(l=>l.includes("at verify")));process.exitCode=1});
