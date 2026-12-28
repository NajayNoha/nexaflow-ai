// Run from project root on this project's dedicated Docker Compose stack only.
const {execFileSync}=require("node:child_process");
const fs=require("node:fs");
const env=require("node:util").parseEnv(fs.readFileSync(".env","utf8"));
function docker(...args){return execFileSync("docker",["compose",...args],{encoding:"utf8",stdio:["pipe","pipe","pipe"]});}
function load(data,kind){
 const path="/tmp/nexaflow-"+kind+".json";
 execFileSync("docker",["compose","exec","-T","n8n","sh","-c","umask 077; cat > "+path],{input:JSON.stringify(data)});
 try{docker("exec","-T","n8n","n8n","import:"+kind,"--input="+path);}
 finally{docker("exec","-T","n8n","unlink",path);}
}
const creds=[
 ["NexaWebhook00001","NexaFlow inbound","X-NexaFlow-Webhook",env.N8N_WEBHOOK_SECRET],
 ["NexaCallback0001","NexaFlow callback","X-NexaFlow-Internal",env.INTERNAL_WORKFLOW_SECRET]
].map(([id,name,header,value])=>({id,name,type:"httpHeaderAuth",data:{name:header,value}}));
if(creds.some(x=>!x.data.value||x.data.value.length<32)||creds[0].data.value===creds[1].data.value)throw Error("Set distinct webhook secrets");
const additions=[require("./03-review-brief.json"),require("./04-recovery.json")];
const upgrade=process.argv.includes("--add-guides");
const flows=upgrade?additions:[...additions,require("./01-support-triage.json"),require("./02-sales-qualification.json")];
try{
 const version=docker("exec","-T","n8n","n8n","--version").trim();
 if(!upgrade) load(creds,"credentials");
 if(!upgrade) console.log("Imported header credentials");
 load(flows,"workflow");
 for(const flow of flows){
  docker("exec","-T","n8n","n8n",version.startsWith("1.")?"update:workflow":"publish:workflow","--id="+flow.id,...(version.startsWith("1.")?["--active=true"]:[]));
  console.log("Activated",flow.name);
 }
 docker("restart","n8n");
}catch(err){console.error("Import failed",String(err.stdout||"").split("\n").filter(x=>/error|failed/i.test(x)&&!/(secret|token|key|header|value)/i.test(x)).slice(-3));process.exitCode=1;}
