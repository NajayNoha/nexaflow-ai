import {z} from "zod";
import {getSession} from "@/lib/supabase/server";
import {admin,dispatch,fail} from "@/lib/jobs";
import {salesConfig} from "@/lib/mode";
import {ticket,recordSchema,analysisSchema} from "@/features/support/triage";

export async function GET(){
 const s=await getSession();
 if(!s)return fail("Sign in required",401);
 const {data,error}=await s.supabase.from("workflow_jobs").select().eq("user_id",s.user.id).eq("module","support")
  .in("status",["needs_review","approved","rejected"]).order("created",{ascending:false}).limit(100);
 return error?fail("Apply Support migration"):Response.json(z.array(recordSchema).parse(data));
}
export async function POST(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required",401);
 const {mode,workflow}=salesConfig();
 const parsed=z.strictObject({input:ticket,mode:z.literal(mode),workflow:z.literal(workflow)}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return fail("Invalid ticket or mode changed. Reload the page.",400);
 return dispatch(s.user.id,"support",parsed.data.input);
}
export async function PATCH(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required",401);
 const parsed=z.strictObject({id:z.uuid(),decision:z.enum(["approved","rejected"]),draft:analysisSchema.shape.draft}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return fail("Invalid reply",400);
 const {id,decision,draft}=parsed.data;
 const match={id,user_id:s.user.id,module:"support",status:"needs_review"};
 const {data}=await s.supabase.from("workflow_jobs").select().match(match).maybeSingle();
 if(!data)return fail("Ticket unavailable or already reviewed",409);
 const result={...recordSchema.parse(data).result,draft};
 const updated=await admin().from("workflow_jobs").update({status:decision,result}).match(match).select().single();
 return updated.data?Response.json(recordSchema.parse(updated.data)):fail("Review unavailable",409);
}
