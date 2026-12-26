import {dispatch} from "@/lib/jobs";
import {salesConfig} from "@/lib/mode";
import {processLive} from "@/lib/live-run";
import {NextRequest,NextResponse} from "next/server";
import {getSession} from "@/lib/supabase/server";
import {submissionSchema,makeRun} from "@/lib/runs";
import {fromRow,toRow} from "@/lib/server-runs";
import {createHash,randomUUID} from "node:crypto";
export async function GET(){
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Sign in to use database-backed runs."},{status:401});
 const {data,error}=await session.supabase.from("automation_runs").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Could not load runs. Apply the database migration first."},{status:503});
 return NextResponse.json({runs:(data??[]).map(fromRow)});
}
export async function POST(req:NextRequest){
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Sign in to use database-backed runs."},{status:401});
 const config=salesConfig();
 if(config.error)return NextResponse.json({error:config.error},{status:503});
 if((req.headers.get("X-Sales-Mode")??"fixture")!==config.mode)return NextResponse.json({error:"Mode changed. Reload Sales before submitting."},{status:409});
 if((req.headers.get("X-Workflow")??"direct")!==config.workflow)return NextResponse.json({error:"Reload to confirm workflow mode."},{status:409});
 const raw=await req.text();
 if(raw.length>15000)return NextResponse.json({error:"Input too large."},{status:413});
 let json:unknown;try{json=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 const parsed=submissionSchema.safeParse(json);
 if(!parsed.success)return NextResponse.json({error:"Invalid run input."},{status:400});
 const s=parsed.data;
 const hash=createHash("sha256").update(JSON.stringify(s.input)).digest("hex");
 if(hash!==s.idempotency_key)return NextResponse.json({error:"Invalid idempotency key."},{status:400});
 const {supabase,user}=session;
 if(config.workflow==="n8n")return dispatch(user.id,"sales",s.input);
 if(config.mode==="live")return processLive(s,user.id,config.cap);
 const existing=await supabase.from("automation_runs").select("*").eq("user_id",user.id).eq("module",s.module).eq("idempotency_key",hash).maybeSingle();
 if(existing.error)return NextResponse.json({error:"Database unavailable."},{status:503});
 if(existing.data)return NextResponse.json({run:fromRow(existing.data),duplicate:true});
 const cap=Math.min(100,Math.max(1,Number(process.env.MAX_AI_RUNS_PER_USER_PER_DAY)||20));
 const start=new Date();start.setUTCHours(0,0,0,0);
 const {count,error:countError}=await supabase.from("automation_runs").select("id",{count:"exact",head:true}).eq("user_id",user.id).gte("created_at",start.toISOString());
 if(countError||count===null)return NextResponse.json({error:"Could not verify usage."},{status:503});
 if(count>=cap)return NextResponse.json({error:"Daily workspace run limit reached."},{status:429});
 const run=makeRun(s,"supabase",randomUUID(),new Date().toISOString());
 const result=await supabase.from("automation_runs").insert(toRow(run,user.id)).select("*").single();
 if(result.error?.code==="23505"){
  const retry=await supabase.from("automation_runs").select("*").eq("user_id",user.id).eq("module",s.module).eq("idempotency_key",hash).maybeSingle();
  if(retry.data)return NextResponse.json({run:fromRow(retry.data),duplicate:true});
 }
 if(result.error||!result.data)return NextResponse.json({error:"Failed to store run. Check database setup."},{status:503});
 return NextResponse.json({run:fromRow(result.data),duplicate:false},{status:201});
}
