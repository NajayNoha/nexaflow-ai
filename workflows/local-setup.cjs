// Pipe local Supabase CLI status -o env into this script. Do not print keys.
const fs=require("node:fs"),{parseEnv}=require("node:util");
const {randomBytes}=require("node:crypto");
const {createClient}=require("../web/node_modules/@supabase/supabase-js");
const vars=parseEnv(fs.readFileSync(0,"utf8"));
const root=parseEnv(fs.readFileSync(".env","utf8"));
const url=vars.API_URL;
if(!["http://127.0.0.1:54321","http://localhost:54321"].includes(url))throw Error("Local Supabase only");
const config={
 NEXT_PUBLIC_SUPABASE_URL:url,
 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:vars.PUBLISHABLE_KEY||vars.ANON_KEY,
 SUPABASE_SECRET_KEY:vars.SECRET_KEY||vars.SERVICE_ROLE_KEY,
 AI_MODE:"fixture",WORKFLOW_MODE:"n8n",
 N8N_WEBHOOK_BASE_URL:"http://127.0.0.1:5678/webhook/nexaflow",
 N8N_WEBHOOK_SECRET:root.N8N_WEBHOOK_SECRET,INTERNAL_WORKFLOW_SECRET:root.INTERNAL_WORKFLOW_SECRET
};
if(Object.values(config).some(v=>!v))throw Error("Missing local service configuration");
const encode=obj=>Object.entries(obj).map(([k,v])=>k+"="+v).join("\n")+"\n";
async function setup(){
 const db=createClient(url,config.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
 if(!fs.existsSync(".env.demo")){
  const account={email:"demo-"+randomBytes(5).toString("hex")+"@example.test",password:randomBytes(24).toString("hex")};
  const {error}=await db.auth.admin.createUser({...account,email_confirm:true});
  if(error)throw Error("Demo user creation failed: "+error.status);
  fs.writeFileSync(".env.demo",encode(account),{flag:"wx",mode:0o600});
 }
 fs.writeFileSync("web/.env.local",encode(config),{flag:"wx",mode:0o600});
 console.log("Local demo account and service configuration ready.");
}
setup().catch(e=>{console.error(e.message);process.exitCode=1});
