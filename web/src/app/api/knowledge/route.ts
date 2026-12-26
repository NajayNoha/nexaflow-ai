import {createHash} from "node:crypto";
import {z} from "zod";
import {getSession} from "@/lib/supabase/server";
import {admin,fail} from "@/lib/jobs";
import {readBody,pdfText,InputError} from "@/features/documents/server";
import {embed} from "@/features/knowledge/embed";
import {answer,chunks,model,documentInput,questionSchema,hitSchema} from "@/features/knowledge/core";

const columns="id,title,chunk_count,created_at";
export async function GET(){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 const {data,error}=await s.supabase.from("knowledge_documents").select(columns)
  .eq("user_id",s.user.id).order("created_at",{ascending:false}).limit(100);
 return error?fail("Check the Knowledge migration."):Response.json(data);
}
export async function DELETE(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 const id=new URL(req.url).searchParams.get("id");
 if(!z.uuid().safeParse(id).success)return fail("Invalid document.",400);
 const {data,error}=await s.supabase.from("knowledge_documents").delete().eq("user_id",s.user.id).eq("id",id).select("id").maybeSingle();
 if(error)return fail("Deletion failed.");
 return data?Response.json(data):fail("Document not found.",404);
}
export async function POST(req:Request){
 const s=await getSession();
 if(!s)return fail("Sign in required.",401);
 const {supabase,user}=s;
 try{
  const url=new URL(req.url);
  const mime=req.headers.get("content-type")?.split(";")[0];
  if(url.searchParams.get("action")==="ask"){
   const q=questionSchema.safeParse((await readBody(req,1600)).toString());
   if(!q.success)return fail("Ask a question of 3–400 characters.",400);
   const [vector]=await embed([q.data]);
   const {data,error}=await supabase.rpc("match_knowledge_chunks",{query_embedding:vector,p_model:model});
   if(error)return fail("Vector lookup failed. Check the Knowledge migration.");
   const hits=z.array(hitSchema).parse(data);
   return Response.json({citations:answer(q.data,hits)});
  }
  if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure server-side database access.");
  if(!["text/plain","text/markdown","application/pdf"].includes(mime??""))return fail("Use text, Markdown or PDF.",415);
  const pdf=mime==="application/pdf";
  const bytes=await readBody(req,pdf?5242880:96000);
  const parsed=documentInput.safeParse({title:req.headers.get("X-Title")?decodeURIComponent(req.headers.get("X-Title")!):"",text:pdf?await pdfText(bytes):bytes.toString().replace(/\r\n?/g,"\n")});
  if(!parsed.success)return fail("Enter a title and 12–24,000 characters of readable text.",400);
  const {title,text}=parsed.data;
  const hash=createHash("sha256").update(text).digest("hex");
  const lookup=()=>supabase.from("knowledge_documents").select(columns).eq("user_id",user.id).eq("doc_hash",hash).maybeSingle();
  const prior=await lookup();
  if(prior.error)return fail("Check the Knowledge migration.");
  if(prior.data)return Response.json({doc:prior.data,duplicate:true});
  const parts=chunks(text);
  const vectors=await embed(parts.map(part=>title+". "+part));
  const {error}=await admin().rpc("index_knowledge",{p_owner:user.id,p_title:title,p_hash:hash,p_model:model,
   p_chunks:parts.map((content,i)=>({content,embedding:vectors[i]}))});
  if(error&&error.code!=="23505")return fail("Indexing failed. No partial document was saved.");
  const {data}=await lookup();
  return data?Response.json({doc:data,duplicate:!!error}):fail("Could not load indexed document.");
 }catch(e){
  if(e instanceof InputError)return fail(e.message,400);
  if(e instanceof Error&&/^(Local embeddings|A passage exceeds|Embedding capacity)/.test(e.message))return fail(e.message);
  return fail("Invalid input or indexing service unavailable.");
 }
}
