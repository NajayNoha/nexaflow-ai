// Requires free loopback port 3000. Mock callbacks, real n8n.
const env=require("node:util").parseEnv(require("node:fs").readFileSync(".env","utf8"));
let test;
const server=require("node:http").createServer(async(req,res)=>{
 if(req.headers["x-nexaflow-internal"]!==env.INTERNAL_WORKFLOW_SECRET)return res.writeHead(401).end();
 let body="";for await(const chunk of req)body+=chunk;
 const data=JSON.parse(body);
 if(data.runId!==test.id||data.module!==test.module)return res.writeHead(400).end();
 if(req.url==="/api/internal/process"&&test.branch==="failed")return res.writeHead(409).end();
 if(req.url==="/api/internal/complete")test.received=data.branch;
 res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify({...data,branch:test.branch}));
});
server.listen(3000,"127.0.0.1",async()=>{
 try{
  for(const module of ["sales","support"])for(const branch of ["normal","review","failed"]){
   test={module,branch,id:crypto.randomUUID()};
   const response=await fetch("http://127.0.0.1:5678/webhook/nexaflow/"+module,{method:"POST",
    headers:{"Content-Type":"application/json","X-NexaFlow-Webhook":env.N8N_WEBHOOK_SECRET},
    body:JSON.stringify({runId:test.id}),signal:AbortSignal.timeout(15000)});
   console.log(module,branch,response.status,test.received);
   require("node:assert/strict").equal(test.received,branch);
  }
 }finally{server.close();}
});
