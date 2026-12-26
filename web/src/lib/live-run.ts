import {localModel} from "./ollama";
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { liveProvider } from "@/features/sales/live";
import { runSchema, type Submission } from "./runs";
import { fromRow, toRow } from "./server-runs";

function failure(error: string, status = 503) {
  return Response.json({error}, {status});
}

// owner comes exclusively from getUser(), never from the submission.
export async function processLive(s: Submission, owner: string, cap: number) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!,
    {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  if(localModel()&&Buffer.byteLength(JSON.stringify(s.input))>3200)return failure("Shorten the local model input.",413);
  const key = (localModel()?localModel()+":":"live:") + s.idempotency_key;
  const {data: day, error} = await db.rpc("reserve_sales", {p_owner:owner,p_key:key,p_limit:cap});
  if (error) return failure("Cannot reserve usage. Check the Sales migration and server key.");
  if (day === "limit") return failure("Daily LIVE allowance reached.", 429);
  if (day === "attempted") return failure("Already attempted today. Check history or retry after midnight UTC.", 409);
  if (day === "duplicate") {
    const {data} = await db.from("automation_runs").select("*").eq("user_id",owner)
      .eq("module","sales").eq("ai_mode","live").eq("idempotency_key",key).single();
    return data ? Response.json({run:fromRow(data),duplicate:true}) : failure("Cannot load prior result.");
  }
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return failure("Usage check failed.");
  const created_at = new Date().toISOString();
  let saved = false;
  try {
    const result = await liveProvider.qualify(s.input);
    const run = runSchema.parse({...s,id:randomUUID(),idempotency_key:key,ai_mode:"live",
      status:"needs_review",workflow_mode:"direct",data_mode:"synthetic",storage:"supabase",
      created_at,finished_at:new Date().toISOString(),result});
    const insert = await db.from("automation_runs").insert(toRow(run,owner));
    if (insert.error) return failure("Could not save LIVE result. Check history before retrying.");
    saved = true;
    return Response.json({run,duplicate:false},{status:201});
  } catch {
    return failure("LIVE request failed or returned unusable evidence. Check provider setup and history. Same input can retry tomorrow UTC.", 502);
  } finally {
    await db.from("sales_attempts").update({outcome:saved?"saved":"failed"})
      .eq("owner_id",owner).eq("day",day).eq("fingerprint",key);
  }
}
