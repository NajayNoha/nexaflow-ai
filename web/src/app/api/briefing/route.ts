import {getSession} from "@/lib/supabase/server";
import {salesConfig} from "@/lib/mode";
import {z} from "zod";

async function guide(path:string, counts:Record<string,number>){
 const response=await fetch(process.env.N8N_WEBHOOK_BASE_URL+"/"+path,{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),
  headers:{"Content-Type":"application/json","X-NexaFlow-Webhook":process.env.N8N_WEBHOOK_SECRET!},
  body:JSON.stringify(counts)
 });
 if(!response.ok) throw Error("Guide unavailable");
 return z.strictObject({action:z.string()}).parse(await response.json()).action;
}

export async function POST(){
 const session=await getSession();
 if(!session)return Response.json({}, {status:401});
 const config=salesConfig();
 if(config.workflow!=="n8n"||config.error)return Response.json({}, {status:503});
 const {supabase,user}=session;
 function jobs(module:string,status:string){
  return supabase.from("workflow_jobs").select("id",{count:"exact",head:true})
   .eq("user_id",user.id).eq("module",module).eq("status",status).eq("mode",config.mode);
 }
 try{
  const rows=await Promise.all([
   supabase.from("automation_runs").select("id",{count:"exact",head:true})
    .eq("user_id",user.id).eq("status","needs_review").eq("ai_mode",config.mode),
   jobs("support","needs_review"),jobs("support","needs_review").eq("branch","review"),
   jobs("sales","failed"),jobs("support","failed")
  ]);
  const [sales,support,urgent,failedSales,failedSupport]=rows.map(row=>{
   if(row.error||row.count===null)throw Error("Counts unavailable");
   return row.count;
  });
  const [priority,recovery]=await Promise.all([
   guide("brief",{sales,support,urgent}),guide("recovery",{sales:failedSales,support:failedSupport})
  ]);
  return Response.json({sales,support,urgent,failedSales,failedSupport,mode:config.mode,
   priority:z.enum(["urgent","sales","support","clear"]).parse(priority),
   recovery:z.enum(["shared","sales","support","clear"]).parse(recovery)});
 }catch{return Response.json({}, {status:503});}
}
