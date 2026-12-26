import {z} from "zod";
import {getSession} from "@/lib/supabase/server";
import {admin,fail} from "@/lib/jobs";
import {readBody} from "@/features/documents/server";
import {embed} from "@/features/knowledge/embed";
import {eventSchema,incidentSchema,rankChecks,rules,classify,decide,identical} from "@/features/payments/core";

async function payload(req:Request){
 try{return JSON.parse((await readBody(req,2048)).toString());}catch{return null;}
}
export async function GET(){
 const session=await getSession();
 if(!session)return fail("Sign in required.",401);
 const {data,error}=await session.supabase.from("payment_incidents").select("*")
  .eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100);
 if(error)return fail("Check the Payment migration.");
 return Response.json(z.array(incidentSchema).parse(data));
}
export async function POST(req:Request){
 const session=await getSession();
 if(!session)return fail("Sign in required.",401);
 const parsed=eventSchema.safeParse(await payload(req));
 if(!parsed.success)return fail("Only allowlisted synthetic events are accepted.",400);
 if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure database service access.");
 const event=parsed.data;
 const lookup=()=>session.supabase.from("payment_incidents").select("*")
  .match({user_id:session.user.id,external_event_id:event.event_id}).maybeSingle();
 function existing(data:unknown){
  const row=incidentSchema.parse(data);
  return identical(row.event,event)?Response.json({row,duplicate:true}):fail("Event ID already used with different details. Generate a new event.",409);
 }
 const prior=await lookup();
 if(prior.error)return fail("Check the Payment migration.");
 if(prior.data)return existing(prior.data);
 let first=0;
 if(event.error_category!=="success"){
  try{first=rankChecks(await embed([event.diagnostic,...rules[event.error_category].checks]));}
  catch{return fail("Local ranking unavailable. Check the MiniLM installation and retry.");}
 }
 const row=classify(event,"local",first);
 const stored=await admin().from("payment_incidents").insert({...row,user_id:session.user.id}).select().single();
 if(stored.error?.code==="23505"){
  const other=await lookup();
  if(other.data)return existing(other.data);
 }
 return stored.data?Response.json({row:incidentSchema.parse(stored.data),duplicate:false},{status:201}):fail("Could not store synthetic event.");
}
export async function PATCH(req:Request){
 const session=await getSession();
 if(!session)return fail("Sign in required.",401);
 const parsed=z.strictObject({id:z.uuid(),decision:z.enum(["reviewed","escalated"])}).safeParse(await payload(req));
 if(!parsed.success)return fail("Invalid review.",400);
 if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure database service access.");
 const {id,decision}=parsed.data;
 const match={id,user_id:session.user.id,status:"needs_review"};
 const {data}=await session.supabase.from("payment_incidents").select("*").match(match).maybeSingle();
 if(!data)return fail("Unavailable or already reviewed.",409);
 const row=incidentSchema.parse(data);
 if(row.severity==="critical"&&decision!=="escalated")return fail("Critical incidents require escalation.",422);
 const {status,reviewed_at}=decide(row,decision);
 const saved=await admin().from("payment_incidents").update({status,reviewed_at}).match(match).select().maybeSingle();
 return saved.data?Response.json(incidentSchema.parse(saved.data)):fail("Review was not saved. Reload the event.",409);
}
