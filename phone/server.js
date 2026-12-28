const express=require("express"),crypto=require("node:crypto");
const app=express();
const digest=require("./worker.json").digest;
app.disable("x-powered-by");
app.use((req,res,next)=>{res.set("Cache-Control","no-store");next()});
app.use(express.static(__dirname+"/public"));
app.use(express.json({limit:"6kb"}));
const jobs=new Map();
let heartbeat=0;
const online=()=>Date.now()-heartbeat<20000;
const current=kind=>Array.from(jobs.values()).reverse().find(j=>j.kind===kind);
function expire(){
 for(const [id,j] of jobs){
  if(!j.done && Date.now()-(j.started||j.created)>(j.started?90000:150000)){
   j.error=true;j.done=Date.now();
  }
  if(j.done && Date.now()-j.done>11000000)jobs.delete(id);
 }
}
app.get("/status",(req,res)=>res.json({online:online()}));
app.post("/run",(req,res)=>{
 const kind=req.body?.kind;
 if(!["sales","support"].includes(kind))return res.sendStatus(400);
 expire();
 let job=current(kind);
 if(job?.done && Date.now()-job.done<(job.error?15000:10800000)){
  return res.json({id:job.id,cached:true,result:job.result,error:job.error});
 }
 if(!online())return res.sendStatus(503);
 if(!job||job.done){
  job={kind,id:crypto.randomUUID(),created:Date.now()};
  jobs.set(job.id,job);
 }
 res.json({id:job.id});
});
app.get("/result/:id",(req,res)=>{
 expire();
 const job=jobs.get(req.params.id);
 if(!job)return res.sendStatus(404);
 res.json({result:job.result||null,error:job.error,started:!!job.started});
});
app.post("/worker",(req,res)=>{
 if(crypto.createHash("sha256").update(req.get("authorization")||"").digest("hex")!==digest)return res.sendStatus(403);
 expire();
 heartbeat=Date.now();
 const job=jobs.get(req.body?.id);
 if(job?.started&&!job.done&&typeof req.body.result==="string"){
  job.done=Date.now();
  if(req.body.result.startsWith("LIVE · "))job.result=req.body.result;
  else job.error=true;
 }
 if(!req.body?.ping){
  const next=Array.from(jobs.values()).find(j=>!j.started&&!j.done);
  if(next){next.started=Date.now();return res.json({kind:next.kind,id:next.id});}
 }
 res.json({});
});
app.listen(process.env.PORT||8080);
