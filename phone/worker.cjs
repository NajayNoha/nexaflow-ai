// Run from the project root. Only the two fixed synthetic prompts can reach localhost.
const fs=require("node:fs"),crypto=require("node:crypto"),{parseEnv}=require("node:util");
const origin="https://organic-ghostwhite-otter-86.hostingersite.com";
const token=fs.readFileSync(".env.phone","utf8").trim();
const account=parseEnv(fs.readFileSync(".env.phone-user","utf8"));
const {request}=require("../web/node_modules/playwright");
async function run(kind){
 const api=await request.newContext({baseURL:"http://127.0.0.1:3000",timeout:75000,maxRedirects:0});
 try{
 const health=await (await api.get("/api/health")).json();
 if(!health.localModel||health.ai!=="live"||health.workflow!=="n8n")throw Error();
 if(!(await api.post("/api/auth/login",{data:account})).ok())throw Error();
 const tag=crypto.randomBytes(4).toString("hex");
 if(kind==="support"){
 const res=await api.post("/api/support",{data:{mode:"live",workflow:"n8n",input:{subject:"Checkout outage "+tag,message:"Checkout is down for all customers. Nobody can place orders."}}});
 if(!res.ok())throw Error();
 const {result:r}=await res.json();
 return ["LIVE · Support · "+r.priority.toUpperCase(),r.escalation||r.next,"Draft for review",r.draft].join("\n\n");
 }
 const input={company:"Atlas Demo "+tag,sector:"Construction",city:"Agadir",website:"",observations:"Missing quote form on mobile.",service:"Web redesign",contact:""};
 const idempotency_key=crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");
 const res=await api.post("/api/runs",{headers:{"X-Workflow":"n8n","X-Sales-Mode":"live"},data:{module:"sales",input,idempotency_key}});
 if(!res.ok())throw Error();
 const {run:{result:r}}=await res.json();
 return ["LIVE · Sales · "+r.score+"/100 priority",r.next_action,"Draft for review",r.email_subject,r.email_draft].join("\n\n");
 }finally{await api.dispose()}
}
async function poll(data){
 const r=await fetch(origin+"/worker",{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),headers:{"Authorization":token,"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!r.ok)throw Error("Relay unavailable");
 return r.json();
}
async function loop(){
 let payload={};
 for(;;){
 try{
 const {id,kind}=await poll(payload);payload={};
 if(["sales","support"].includes(kind)&&typeof id==="string"&&/^[a-f0-9-]{36}$/.test(id)){
 let result="Live run unavailable. Check the host PC and demo limits.";
 {
 const timer=setInterval(()=>poll({ping:true}).catch(()=>{}),5000);
 try{result=await run(kind)}catch{console.warn("Local run failed",kind)}finally{clearInterval(timer)}
 }
 payload={id,result};continue;
 }
 }catch{console.warn("Relay unreachable")}
 await new Promise(resolve=>setTimeout(resolve,3000));
 }
}
loop();
