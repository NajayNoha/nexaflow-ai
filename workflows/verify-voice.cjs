// Local synthetic booking verification only. Does not contact a voice provider.
const {readFileSync}=require("node:fs");
const {parseEnv}=require("node:util");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const {request}=require("../web/node_modules/playwright");
const assert=require("node:assert/strict");
const cfg=parseEnv(readFileSync("web/.env.local","utf8"));
const url=cfg.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url),"Use only the local test stack");
const auth={persistSession:false,autoRefreshToken:false};
const db=createClient(url,cfg.SUPABASE_SECRET_KEY,{auth});
const demo=parseEnv(readFileSync(".env.demo","utf8"));
const other=createClient(url,cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth});
const baseURL="http://127.0.0.1:3000", path="/api/voice/bookings";
async function verify(){
 const api=await request.newContext({baseURL}),stranger=await request.newContext({baseURL});
 const account={email:"voice-"+crypto.randomUUID()+"@example.test",password:crypto.randomUUID()};
 const {data:{user}}=await db.auth.admin.createUser({...account,email_confirm:true});
 assert.ok(user,"Local test account creation failed");
 try{
  for(const [agent,data] of [[api,account],[stranger,demo]])assert.equal((await agent.post("/api/auth/login",{data})).status(),200);
  assert.ok(!(await other.auth.signInWithPassword(demo)).error);
  const p={contact_alias:"Demo A",purpose:"website",starts_at:"2027-01-11T10:00:00.000Z",language:"en",confirmation:"CONFIRM"};
  const submit=data=>api.post(path,{data});
  for(const patch of [{confirmation:"yes"},{confirmation:undefined},{contact_alias:"real name"},{starts_at:"2027-01-11T11:00:00Z"},{user_id:user.id}])assert.equal((await submit({...p,...patch})).status(),400);
  assert.deepEqual(await (await api.get(path)).json(),[]);
  const pair=await Promise.all([submit(p),submit(p)]);
  assert.deepEqual(pair.map(r=>r.status()).sort(),[201,409]);
  const row=await pair.find(r=>r.status()===201).json();
  assert.equal(row.starts_at,p.starts_at);
  assert.equal(row.source,"simulated_text");
  assert.equal((await (await api.get(path)).json()).length,1);
  assert.ok(!(await (await stranger.get(path)).json()).some(r=>r.id===row.id));
  const foreign=await other.from("demo_bookings").select("id").eq("id",row.id);
  assert.equal(foreign.error,null);
  assert.deepEqual(foreign.data,[]);
  const direct=await other.from("demo_bookings").insert({user_id:user.id,contact_alias:p.contact_alias,purpose:p.purpose,starts_at:p.starts_at});
  assert.ok(direct.error,"Direct authenticated insertion must be denied");
  console.log("Explicit confirmation, invalid requests, atomic slot conflict, persistence, and owner isolation passed.");
 }finally{
  await api.dispose();await stranger.dispose();
  assert.ok(!(await db.auth.admin.deleteUser(user.id)).error);
 }
}
verify().catch(e=>{console.error(e.message.split("\n")[0]);process.exitCode=1});
