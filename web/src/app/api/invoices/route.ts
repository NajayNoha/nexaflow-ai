import {localModel,providerError} from "@/lib/ollama";
import {createHash} from "node:crypto";
import {z} from "zod";
import {admin,fail} from "@/lib/jobs";
import {getSession} from "@/lib/supabase/server";
import {csv,extract,fields,invoice,review,source,validate,type Fields} from "@/features/documents/invoice";
import {InputError,liveExtract,pdfText,readBody} from "@/features/documents/server";

function amounts(f:Fields){
 const {subtotal,tax,total,errors}=validate(f);
 return {subtotal_minor:subtotal,tax_minor:tax,total_minor:total,errors};
}
export async function GET(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 const id=new URL(req.url).searchParams.get("export");
 const query=s.supabase.from("invoices").select("*").eq("user_id",s.user.id);
 if(id!==null){
  if(!z.uuid().safeParse(id).success)return fail("Invalid invoice.",400);
  const {data}=await query.eq("id",id).maybeSingle();
  if(!data)return fail("Invoice not found.",404);
  if(data.status!=="approved")return fail("Approval required.",409);
  return new Response(csv(invoice.parse(data)),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="invoice-'+id+'.csv"',"Cache-Control":"private, no-store"}});
 }
 const {data,error}=await query.order("created_at",{ascending:false}).limit(100);
 return error?fail("Apply the invoice migration."):Response.json(z.array(invoice).parse(data));
}
export async function POST(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 const mode=process.env.DOCUMENT_AI_MODE??"fixture";
 if(mode!=="fixture"&&mode!=="live")return fail("Set DOCUMENT_AI_MODE to fixture or live.");
 if(req.headers.get("X-Document-Mode")!==mode)return fail("Mode changed. Reload before extracting.",409);
 if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure database service access.");
 const mime=req.headers.get("content-type")?.split(";")[0];
 if(mime!=="application/pdf"&&mime!=="text/plain")return fail("Use PDF or plain text.",415);
 const pdf=mime==="application/pdf";
 try{
  const bytes=await readBody(req,pdf?5*1024*1024:96000);
  const input=source.safeParse(pdf?await pdfText(bytes):bytes.toString("utf8"));
  if(!input.success||input.data.includes("\u0000"))return fail("Use 12–24,000 characters of invoice text.",400);
  const text=input.data.replaceAll("\r\n","\n");
  const fingerprint=createHash("sha256").update(mode==="live"&&localModel()?localModel()+":":"").update(text).digest("hex");
  const match={user_id:s.user.id,mode,fingerprint};
  const lookup=()=>s.supabase.from("invoices").select("*").match(match).maybeSingle();
  const prior=await lookup();
  if(prior.error)return fail("Check invoice migration.");
  if(prior.data)return Response.json({row:invoice.parse(prior.data),duplicate:true});
  const db=admin();
  let details:Fields;
  let day:string|undefined;
  const key="invoice:"+fingerprint;
  if(mode==="live"){
   const limit=Number(process.env.MAX_AI_RUNS_PER_USER_PER_DAY??20);
   if(localModel() && Buffer.byteLength(text)>3200)return fail("Local invoices must fit 3,200 bytes. Paste a shorter excerpt.",413);
   if(providerError()||!Number.isInteger(limit)||limit<1||limit>100)
    return fail(providerError()||"Check daily allowance.");
   const reservation=await db.rpc("reserve_sales",{p_owner:s.user.id,p_key:key,p_limit:limit});
   if(reservation.error)return fail("Could not reserve model usage.");
   if(!/^\d{4}-\d{2}-\d{2}$/.test(reservation.data))return fail("Daily limit or previous attempt. Check history and retry tomorrow UTC.",429);
   day=reservation.data;
  }
  let saved=false;
  try{
   details=mode==="live"?await liveExtract(text):extract(text);
   const result=await db.from("invoices").insert({...match,origin:pdf?"pdf":"text",original:details,details,...amounts(details)}).select().single();
   saved=!result.error;
   if(result.error?.code==="23505"){
    const other=await lookup();
    if(other.data)return Response.json({row:invoice.parse(other.data),duplicate:true});
   }
   return saved?Response.json({row:invoice.parse(result.data),duplicate:false},{status:201}):fail("Invoice could not be saved.");
  }finally{
   if(day)await db.from("sales_attempts").update({outcome:saved?"saved":"failed"}).match({owner_id:s.user.id,day,fingerprint:key});
  }
 }catch(e){return e instanceof InputError?fail(e.message,400):fail("Extraction failed. Check the document and provider settings.",502);}
}
export async function PATCH(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure database service access.");
 let body;
 try{body=JSON.parse((await readBody(req,12000)).toString());}catch{return fail("Invalid review.",400);}
 const parsed=z.strictObject({id:z.uuid(),details:fields,status:z.enum(["approved","rejected"])}).safeParse(body);
 if(!parsed.success)return fail("Check review fields.",400);
 const {id,details,status}=parsed.data;
 const match={id,user_id:s.user.id,status:"needs_review"};
 const {data}=await s.supabase.from("invoices").select().match(match).maybeSingle();
 if(!data)return fail("Invoice unavailable or already reviewed.",409);
 let row;
 try{row=review(invoice.parse(data),details,status);}catch{return fail("Correct validation issues before approval.",422);}
 const updated=await admin().from("invoices").update({details:row.details,status,...amounts(row.details),reviewed_at:new Date().toISOString()}).match(match).select().maybeSingle();
 return updated.data?Response.json(invoice.parse(updated.data)):fail("Review could not be saved.",409);
}
