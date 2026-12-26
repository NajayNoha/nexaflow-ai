import {localModel} from "@/lib/ollama";
import {salesConfig} from "@/lib/mode";
import {notFound} from "next/navigation";
import {Workspace} from "@/components/workspace";
import {getSession,isSupabaseConfigured} from "@/lib/supabase/server";
import {fromRow} from "@/lib/server-runs";
import type {Run} from "@/lib/runs";
const sections=["overview","sales","support","documents","knowledge","payments","voice","runs","settings","login"];
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{section?:string[]}>,searchParams:Promise<{run?:string}>}){
 const {section=[]}=await params;if(section.length>1)notFound();
 const current=section[0]||"overview";if(!sections.includes(current))notFound();
 const {run}=await searchParams;
 const configured=isSupabaseConfigured();
 const session=await getSession();
 let initial:Run[]=[];let databaseError="";
 if(session){
  const {data,error}=await session.supabase.from("automation_runs").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100);
  if(error)databaseError="Database setup is incomplete. Apply the Phase 0 migration before creating runs.";
  else {try{initial=(data??[]).map(fromRow);}catch{databaseError="Run data is incompatible with this version.";}}
 }
 const {mode,error,workflow}=salesConfig();
 return <Workspace model={localModel()} documentMode={process.env.DOCUMENT_AI_MODE??"fixture"} n8n={workflow==="n8n"} live={mode==="live"} setupError={error || ((mode==="live"||workflow==="n8n")&&!session?"Sign in to use the configured workflow.":"")} section={current} requestedRun={run} configured={configured} signedIn={!!session} initialRuns={initial} databaseError={databaseError}/>;
}
