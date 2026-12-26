import {NextResponse} from "next/server";
import {getSupabase} from "@/lib/supabase/server";
import {z} from "zod";
const formSchema=z.object({email:z.email().max(254),password:z.string().min(8).max(256)}).strict();
export async function POST(req:Request){
 const s=await getSupabase();if(!s)return NextResponse.json({error:"Supabase is not configured."},{status:503});
 const raw=await req.text();if(raw.length>2000)return NextResponse.json({error:"Invalid credentials."},{status:400});
 let json:unknown;try{json=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid input."},{status:400});}
 const p=formSchema.safeParse(json);if(!p.success)return NextResponse.json({error:"Enter a valid email and password."},{status:400});
 const {error}=await s.auth.signInWithPassword(p.data);
 if(error)return NextResponse.json({error:"Sign-in unsuccessful. Check your credentials."},{status:401});
 return NextResponse.json({ok:true});
}
