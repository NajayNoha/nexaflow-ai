const assert=require("node:assert/strict"),env=require("node:util").parseEnv,read=p=>env(require("node:fs").readFileSync(p,"utf8"));
const cfg=read("web/.env.local");
async function main(){
 assert.match(cfg.N8N_WEBHOOK_BASE_URL,/^http:\/\/(localhost|127\.0\.0\.1):/);
 for(const [path,list] of [["brief",["clear","sales","support","sales","urgent"]],["recovery",["clear","sales","support","shared"]]]){
 for(const [i,expected] of list.entries()){
 const r=await fetch(cfg.N8N_WEBHOOK_BASE_URL+"/"+path,{method:"POST",headers:{"Content-Type":"application/json","X-NexaFlow-Webhook":cfg.N8N_WEBHOOK_SECRET},body:JSON.stringify({sales:i&1,support:i===4?1:i>>1,urgent:i===4?1:0})});
 assert.equal(r.status,200);assert.equal((await r.json()).action,expected);
 }
 console.log(path,"all branches passed");
 }
 const api=await require("../web/node_modules/playwright").request.newContext({baseURL:"http://127.0.0.1:3000"});
 assert.equal((await api.post("/api/briefing")).status(),401);
 assert.equal((await api.post("/api/auth/login",{data:read(".env.demo")})).status(),200);
 const result=await api.post("/api/briefing");
 assert.equal(result.status(),200);
 console.log("Authenticated brief passed", (await result.json()).mode);
 await api.dispose();
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
