import { z } from "zod";
import { salesInputSchema,salesResultSchema,type SalesInput,type SalesResult } from "@/features/sales/schema";
import { qualifyFixture } from "@/features/sales/fixture";
export const statuses=["queued","running","needs_review","succeeded","failed","approved","rejected"] as const;
export const statusSchema=z.enum(statuses);
export type RunStatus=z.infer<typeof statusSchema>;
export const reviewSchema=z.object({decision:z.enum(["approved","rejected"]),email_subject:z.string().trim().min(1).max(200),email_draft:z.string().trim().min(1).max(2000),linkedin_draft:z.string().trim().min(1).max(1000)}).strict();
export type Review=z.infer<typeof reviewSchema>;
export const runSchema=z.object({
 id:z.uuid(),module:z.literal("sales"),status:statusSchema,ai_mode:z.enum(["fixture","live"]),workflow_mode:z.enum(["direct","n8n"]),data_mode:z.literal("synthetic"),
 input:salesInputSchema,result:salesResultSchema,idempotency_key:z.string().min(1).max(128),created_at:z.iso.datetime({offset:true}),finished_at:z.iso.datetime({offset:true}),
 storage:z.enum(["browser","supabase"]),
});
export type Run=z.infer<typeof runSchema>;
export const submissionSchema=z.object({module:z.literal("sales"),input:salesInputSchema,idempotency_key:z.string().regex(/^[0-9a-f]{64}$/)}).strict();
export type Submission=z.infer<typeof submissionSchema>;
export interface AutomationProvider {readonly mode:"fixture"|"live";qualify(input:SalesInput):SalesResult|Promise<SalesResult>;}
export const fixtureProvider:AutomationProvider={mode:"fixture",qualify:qualifyFixture};
export function makeRun(submission:Submission,storage:Run["storage"],id:string,now:string):Run{
 const s=submissionSchema.parse(submission);
 return runSchema.parse({id,module:"sales",status:"needs_review",ai_mode:"fixture",workflow_mode:"direct",data_mode:"synthetic",input:s.input,result:fixtureProvider.qualify(s.input),idempotency_key:s.idempotency_key,storage,created_at:now,finished_at:now});
}
export function applyReview(run:Run,raw:Review):Run{
 const review=reviewSchema.parse(raw);
 if(run.status!=="needs_review")throw new Error("This run has already been reviewed.");
 return runSchema.parse({...run,status:review.decision,result:{...run.result,email_subject:review.email_subject,email_draft:review.email_draft,linkedin_draft:review.linkedin_draft}});
}
export function parseStoredRuns(value:string|null):Run[]{
 if(!value)return [];
 try {const parsed=z.array(runSchema).safeParse(JSON.parse(value));return parsed.success?parsed.data.filter(r=>r.ai_mode==="fixture"&&r.storage==="browser"):[];}catch{return [];}
}
export async function submissionFor(input:SalesInput):Promise<Submission>{
 const cleaned=salesInputSchema.parse(input);
 const buffer=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(cleaned)));
 const idempotency_key=Array.from(new Uint8Array(buffer)).map(v=>v.toString(16).padStart(2,"0")).join("");
 return {module:"sales",input:cleaned,idempotency_key};
}
