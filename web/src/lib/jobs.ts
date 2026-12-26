import {localModel} from "./ollama";
import {liveProvider} from "@/features/sales/live";
import "server-only";
import {createClient} from "@supabase/supabase-js";
import {createHash,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {ticket,triage,recordSchema,resultSchema} from "@/features/support/triage";
import {analyze} from "@/features/support/provider";
import {qualifyFixture} from "@/features/sales/fixture";
import {salesInputSchema,salesResultSchema} from "@/features/sales/schema";
import {fromRow,toRow} from "./server-runs";
import {runSchema} from "./runs";
import {salesConfig} from "./mode";

export function admin(){
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,
 {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
const moduleSchema=z.enum(["sales","support"]);
type Module=z.infer<typeof moduleSchema>;
const callback=z.strictObject({runId:z.uuid(),module:moduleSchema,branch:z.enum(["review","normal","failed"]).optional()});
export const fail=(error:string,status=503)=>Response.json({error},{status});
function branchFor(module:Module,result:unknown){
 return (module==="sales"?salesResultSchema.parse(result).score>=70:!!resultSchema.parse(result).escalation)?"review":"normal";
}
async function processJob(id:string,module:Module){
 const db=admin();
 const {data:job}=await db.from("workflow_jobs").update({status:"running"}).eq("id",id).eq("module",module)
  .eq("status","queued").select().single();
 if(!job)throw new Error("Claim failed");
 const config=salesConfig();
 if(config.error||job.mode!==config.mode||job.workflow!==config.workflow)throw new Error("Configuration changed");
 let result;
 if(job.mode==="live"){
  if(module==="sales"&&!localModel())throw Error("Unsupported provider");
  const key=module+":"+job.fingerprint;
  const {data:day}=await db.rpc("reserve_sales",{p_owner:job.user_id,p_key:key,p_limit:config.cap});
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error("Usage blocked");
  try{
   result=module==="sales"?await liveProvider.qualify(salesInputSchema.parse(job.input)):await analyze(ticket.parse(job.input));
  }finally{
   await db.from("sales_attempts").update({outcome:result?"saved":"failed"}).eq("owner_id",job.user_id).eq("day",day).eq("fingerprint",key);
  }
 }else result=module==="sales"?qualifyFixture(salesInputSchema.parse(job.input)):triage(ticket.parse(job.input));
 const branch=branchFor(module,result);
 const {data}=await db.from("workflow_jobs").update({result,status:"processed"}).eq("id",id)
  .eq("user_id",job.user_id).eq("status","running").select("id").single();
 if(!data)throw new Error("Processing interrupted");
 return {runId:id,module,branch};
}
async function complete(id:string,module:Module,branch:string){
 const db=admin();
 const {data:job}=await db.from("workflow_jobs").select().eq("id",id).eq("module",module).single();
 if(!job||!job.user_id)throw new Error("Missing job");
 if(job.status==="needs_review"&&job.branch===branch)return;
 if(job.status!=="processed"||branch!==branchFor(module,job.result))throw new Error("Invalid branch");
 if(module==="sales"){
  const run=runSchema.parse({id,module,status:"needs_review",ai_mode:job.mode,workflow_mode:job.workflow,
   data_mode:"synthetic",input:job.input,result:job.result,idempotency_key:(job.mode==="live"?"ollama:":"n8n:")+job.fingerprint,
   created_at:job.created,finished_at:new Date().toISOString(),storage:"supabase"});
  const {error}=await db.from("automation_runs").insert(toRow(run,job.user_id));
  if(error&&error.code!=="23505")throw new Error("Save failed");
 }
 const {data}=await db.from("workflow_jobs").update({status:"needs_review",branch}).eq("id",id)
  .eq("user_id",job.user_id).eq("status","processed").select("id").single();
 if(!data)throw new Error("State changed");
}
export async function internal(req:Request,action:"process"|"complete"){
 const secret=process.env.INTERNAL_WORKFLOW_SECRET??"";
 const supplied=Buffer.from(req.headers.get("x-nexaflow-internal")??"");
 if(secret.length<32||supplied.length!==Buffer.byteLength(secret)||!timingSafeEqual(supplied,Buffer.from(secret)))return fail("Unauthorized",401);
 if(salesConfig().workflow!=="n8n"||salesConfig().error)return fail("Workflow disabled",409);
 const body=callback.safeParse(await req.json().catch(()=>null));
 if(!body.success)return fail("Invalid job",400);
 const {runId,module,branch}=body.data;
 const {data:target}=await admin().from("workflow_jobs").select("user_id").match({id:runId,module,workflow:"n8n"}).maybeSingle();
 if(!target?.user_id)return fail("Unknown workflow job",404);
 try{
  if(action==="process")return Response.json(await processJob(runId,module));
  if(branch==="failed"){
   await admin().from("workflow_jobs").update({status:"failed"}).eq("id",runId).eq("module",module).in("status",["queued","running","processed"]);
  }else await complete(runId,module,branch??"");
  return Response.json({runId,branch});
 }catch{return fail("Workflow state or validation error",409);}
}

export async function dispatch(owner:string,module:Module,input:unknown){
 const {mode,workflow,error}=salesConfig();
 if(error||!process.env.SUPABASE_SECRET_KEY)return fail(error||"Configure the server database secret.");
 if(module==="sales"&&mode==="live"&&!localModel())return fail("LIVE Sales requires DIRECT mode.");
 const db=admin();
 if(mode==="live"&&localModel()&&Buffer.byteLength(JSON.stringify(input))>3200)return fail("Shorten input to fit the local model (3,200 bytes including field names).",413);
 const fingerprint=createHash("sha256").update(mode==="live"&&localModel()?localModel()+":":"").update(JSON.stringify(input)).digest("hex");
 const fields={user_id:owner,module,mode,workflow,fingerprint};
 const created=await db.from("workflow_jobs").insert({...fields,input}).select("id").single();
 let id=created.data?.id;
 if(created.error?.code==="23505"){
  const {data}=await db.from("workflow_jobs").select("id,status,created").match(fields).single();
  if(!data)return fail("Could not recover job.");
  id=data.id;
  if(["queued","running","processed"].includes(data.status)&&Date.now()-Date.parse(data.created)>120000){
   await db.from("workflow_jobs").update({status:"failed"}).eq("id",id).eq("user_id",owner).eq("status",data.status);
   return fail("Stale job stopped. Submit again to retry.",409);
  }
  if(data.status==="failed"){
   const retry=await db.from("workflow_jobs").update({status:"queued",created:new Date().toISOString(),result:null})
    .eq("id",id).eq("user_id",owner).eq("status","failed").select("id").single();
   if(!retry.data)return fail("Retry already started.",409);
   created.data=retry.data;
  }
 }
 if(!id)return fail("Apply the Support migration and check database access.");
 if(created.data){
  try{
   if(workflow==="n8n"){
    const response=await fetch(process.env.N8N_WEBHOOK_BASE_URL+"/"+module,{method:"POST",redirect:"error",
     headers:{"Content-Type":"application/json","X-NexaFlow-Webhook":process.env.N8N_WEBHOOK_SECRET!},
     body:JSON.stringify({runId:id}),signal:AbortSignal.timeout(45000)});
    if(!response.ok)throw new Error("Dispatch failed");
   }else{
    const result=await processJob(id,module);
    await complete(id,module,result.branch);
   }
  }catch{
   await db.from("workflow_jobs").update({status:"failed"}).eq("id",id).eq("user_id",owner).in("status",["queued","running","processed"]);
   return fail(mode==="live"&&localModel()?"Workflow failed. Check local Ollama, the model, and n8n. Invalid output or daily limits can also block a run.":"Workflow failed. Check service availability, provider limits and validation before retrying.");
  }
 }
 const {data:row}=await db.from("workflow_jobs").select().match(fields).eq("id",id).single();
 if(!row||!["needs_review","approved","rejected"].includes(row.status))return fail("Job not complete. Check history before retrying.",409);
 if(module==="support")return Response.json(recordSchema.parse(row));
 const {data}=await db.from("automation_runs").select().eq("user_id",owner).eq("id",id).single();
 return data?Response.json({run:fromRow(data),duplicate:!created.data}):fail("Result unavailable.");
}
