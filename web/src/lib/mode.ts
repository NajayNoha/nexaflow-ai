import "server-only";

export function salesConfig() {
  const mode = process.env.AI_MODE ?? "fixture";
  const cap = Number(process.env.MAX_AI_RUNS_PER_USER_PER_DAY ?? 20);
  let error = "";
  const workflow=process.env.WORKFLOW_MODE??"direct";
  if(workflow!=="direct"&&workflow!=="n8n") error="Choose direct or n8n.";
  else if(workflow==="n8n"&&(!process.env.N8N_WEBHOOK_BASE_URL||(process.env.N8N_WEBHOOK_SECRET?.length??0)<32||
   (process.env.INTERNAL_WORKFLOW_SECRET?.length??0)<32||!process.env.SUPABASE_SECRET_KEY))
   error="Configure n8n webhook URL, independent secrets and database service secret, or select direct.";
  else if (mode !== "live" && mode !== "fixture")
    error = "Set AI_MODE to fixture or live.";
  else if (mode === "live") {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        !process.env.SUPABASE_SECRET_KEY || !process.env.OPENAI_API_KEY?.trim() || !process.env.OPENAI_CHAT_MODEL?.trim())
      error = "LIVE requires Supabase, a server secret, OpenAI key and model in web/.env.local.";
    else if (!Number.isInteger(cap) || cap < 1 || cap > 100)
      error = "Set the daily AI run limit between 1 and 100.";
  }
  return {mode, cap, error,workflow};
}
