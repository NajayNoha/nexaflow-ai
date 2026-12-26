import {localModel} from "@/lib/ollama";
import {salesConfig} from "@/lib/mode";
import {NextResponse} from "next/server";
import {isSupabaseConfigured} from "@/lib/supabase/server";
export function GET(){return NextResponse.json({status:"ok",localModel:localModel()||null,version:"0.1.0",database_configured:isSupabaseConfigured(),ai:salesConfig().error?"configuration-error":salesConfig().mode,workflow:salesConfig().workflow,voice:{mode:"simulated-text",live:false},payments:{data:"synthetic",ranking:isSupabaseConfigured()?"local":"fixture",workflow:"direct"},knowledge:{retrieval:isSupabaseConfigured()?"local-pgvector":"fixture-keyword",answers:"extractive"},documents:{ai:process.env.DOCUMENT_AI_MODE==="live"?"live":(process.env.DOCUMENT_AI_MODE??"fixture")==="fixture"?"fixture":"configuration-error",workflow:"direct"}});}

