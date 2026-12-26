import {NextResponse} from "next/server";
import {getSession} from "@/lib/supabase/server";
import {fromRow} from "@/lib/server-runs";
import {applyReview,reviewSchema} from "@/lib/runs";
import {z} from "zod";
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!z.uuid().safeParse(id).success)return NextResponse.json({error:"Not found."},{status:404});
 const session=await getSession();if(!session)return NextResponse.json({error:"Sign in required."},{status:401});
 const raw=await req.text();if(raw.length>10000)return NextResponse.json({error:"Review too large."},{status:413});
 let json:unknown;try{json=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 const parsed=reviewSchema.safeParse(json);if(!parsed.success)return NextResponse.json({error:"Invalid review."},{status:400});
 const found=await session.supabase.from("automation_runs").select("*").eq("id",id).eq("user_id",session.user.id).maybeSingle();
 if(found.error)return NextResponse.json({error:"Database unavailable."},{status:503});if(!found.data)return NextResponse.json({error:"Not found."},{status:404});
 let run;try{run=applyReview(fromRow(found.data),parsed.data);}catch{return NextResponse.json({error:"This run has already been reviewed."},{status:409});}
 const result=await session.supabase.from("automation_runs").update({status:run.status,result_json:run.result}).eq("id",id).eq("user_id",session.user.id).eq("status","needs_review").select("*").maybeSingle();
 if(result.error)return NextResponse.json({error:"Could not save review."},{status:503});
 if(!result.data)return NextResponse.json({error:"Review already changed."},{status:409});
 return NextResponse.json({run:fromRow(result.data)});
}
