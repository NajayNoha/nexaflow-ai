import "server-only";
import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
export function isSupabaseConfigured(){return !!(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);}
export async function getSupabase(){
 if(!isSupabaseConfigured())return null;
 const store=await cookies();
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  cookies:{getAll:()=>store.getAll(),setAll:(items)=>{try{items.forEach(({name,value,options})=>store.set(name,value,options));}catch{/* Server Component read-only cookie context. */}}}
 });
}
export async function getSession(){
 const supabase=await getSupabase();
 if(!supabase)return null;
 const {data:{user},error}=await supabase.auth.getUser();
 return !error&&user?{supabase,user}:null;
}
