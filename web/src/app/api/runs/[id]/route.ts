import {NextResponse} from "next/server";
import {getSession} from "@/lib/supabase/server";
import {fromRow} from "@/lib/server-runs";
import {z} from "zod";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!z.uuid().safeParse(id).success)return NextResponse.json({error:"Not found."},{status:404});
 const session=await getSession();if(!session)return NextResponse.json({error:"Sign in required."},{status:401});
 const {data,error}=await session.supabase.from("automation_runs").select("*").eq("id",id).eq("user_id",session.user.id).maybeSingle();
 if(error)return NextResponse.json({error:"Database unavailable."},{status:503});
 if(!data)return NextResponse.json({error:"Not found."},{status:404});
 return NextResponse.json({run:fromRow(data)});
}
