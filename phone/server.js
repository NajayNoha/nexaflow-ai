const express=require("express"),crypto=require("node:crypto");
const app=express();
const digest=require("./worker.json").digest;
app.disable("x-powered-by");
app.use(express.static(__dirname+"/public"));
app.use(express.json({limit:"6kb"}));
let job,heartbeat=0,last=0;
app.use((req,res,next)=>{res.set("Cache-Control","no-store");next()});
app.get("/status",(req,res)=>res.json({online:Date.now()-heartbeat<20000}));
app.post("/run",(req,res)=>{
 const kind=req.body?.kind,now=Date.now();
 if(!["sales","support"].includes(kind))return res.sendStatus(400);
 if(now-heartbeat>20000)return res.sendStatus(503);
 if(now-last<60000||job&&now-last<110000&&!job.result)return res.sendStatus(429);
 last=now;
 job={kind,id:crypto.randomUUID()};
 res.json({id:job.id});
});
app.get("/result/:id",(req,res)=>{
 if(!job||job.id!==req.params.id)return res.sendStatus(404);
 res.json({result:job.result||null});
});
app.post("/worker",(req,res)=>{
 if(crypto.createHash("sha256").update(req.get("authorization")||"").digest("hex")!==digest)return res.sendStatus(403);
 heartbeat=Date.now();
 if(job&&job.id===req.body?.id&&typeof req.body.result==="string")job.result=req.body.result;
 if(job&&!job.taken&&heartbeat-last<30000){
  job.taken=true;
  return res.json({kind:job.kind,id:job.id});
 }
 res.json({});
});
app.listen(process.env.PORT||8080);
