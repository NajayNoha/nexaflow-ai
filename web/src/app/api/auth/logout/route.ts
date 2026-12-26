import {NextResponse} from "next/server";
import {getSupabase} from "@/lib/supabase/server";
export async function POST(){const s=await getSupabase();if(s)await s.auth.signOut();return NextResponse.json({ok:true});}
