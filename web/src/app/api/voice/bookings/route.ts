import {z} from "zod";
import {getSession} from "@/lib/supabase/server";
import {admin,fail} from "@/lib/jobs";
import {readBody} from "@/features/documents/server";
import {bookingSchema,confirmationSchema} from "@/features/voice/core";

// PostgREST may serialize timestamptz with +00:00 instead of .000Z.
function normalize(row:Record<string,unknown>){
 return bookingSchema.parse({...row,starts_at:new Date(String(row.starts_at)).toISOString()});
}
export async function GET(){
 const session=await getSession();
 if(!session)return fail("Sign in required.",401);
 const {data,error}=await session.supabase.from("demo_bookings").select("*").eq("user_id",session.user.id).order("starts_at");
 if(error)return fail("Booking history unavailable. Apply the Voice migration.");
 try{return Response.json(z.array(bookingSchema).parse(data.map(normalize)));}catch{return fail("Invalid booking history.");}
}
export async function POST(req:Request){
 const session=await getSession();
 if(!session)return fail("Sign in required.",401);
 let body:unknown;
 try{body=JSON.parse((await readBody(req,1024)).toString());}catch{return fail("Invalid booking request.",400);}
 const parsed=confirmationSchema.safeParse(body);
 if(!parsed.success)return fail("Choose a seeded demo slot and explicitly confirm the booking.",400);
 if(!process.env.SUPABASE_SECRET_KEY)return fail("Configure database service access.");
 const {contact_alias,purpose,starts_at}=parsed.data;
 const {data,error}=await admin().from("demo_bookings").insert({user_id:session.user.id,contact_alias,purpose,starts_at,status:"confirmed",source:"simulated_text"}).select("*").single();
 if(error?.code==="23505")return fail("This demo slot is already booked.",409);
 if(error||!data)return fail("Booking could not be saved. Check the Voice migration.");
 try{return Response.json(normalize(data),{status:201});}catch{return fail("Invalid booking response.");}
}
