import {afterEach, expect, it, vi} from "vitest";
import {example,examples,qualificationFacts} from "@/features/sales/fixture";
import {liveProvider,validatedResult} from "@/features/sales/live";
import {salesConfig} from "./mode";
import {processLive} from "./live-run";

vi.mock("server-only",()=>({}));
const {rpc,from}=vi.hoisted(()=>({rpc:vi.fn(),from:vi.fn()}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({rpc,from})}));
const drafts={quote:"service descriptions are brief",opportunity:"Étudier le parcours client",
 email_subject:"Votre site",email_draft:"Bonjour, pouvons-nous échanger ?",linkedin_draft:"Bonjour, un échange ?"};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});

it("scores only supplied signals",()=>{
 expect(qualificationFacts(examples[2]).score_breakdown.evidence).toBe(0);
 expect(validatedResult(example,drafts).score).toBe(70);
});
it.each([{quote:"invented observation"},{score:100},{email_draft:"test@example.com"},{linkedin_draft:" "},{email_subject:"x".repeat(201)}])("rejects unsafe or invalid output %j",patch=>{
 expect(()=>validatedResult(example,{...drafts,...patch})).toThrow();
});
it("blocks unconfigured LIVE and unsupported workflows",()=>{
 vi.stubEnv("AI_MODE","live");vi.stubEnv("OPENAI_API_KEY","");
 expect(salesConfig().error).toMatch(/LIVE/);
 vi.stubEnv("WORKFLOW_MODE","n8n");
 expect(salesConfig().error).toMatch(/direct/);
});
it.each([["limit",429],["attempted",409],[null,503]])("stops before model for reservation %s",async(data,status)=>{
 const fetchMock=vi.fn();vi.stubGlobal("fetch",fetchMock);
 rpc.mockResolvedValueOnce({data});
 const result=await processLive({module:"sales",input:example,idempotency_key:"a".repeat(64)},"owner",3);
 expect(result.status).toBe(status);expect(fetchMock).not.toHaveBeenCalled();
});
it("uses the SDK structured response and rejects incomplete responses without retry",async()=>{
 vi.stubEnv("OPENAI_API_KEY","mock");vi.stubEnv("OPENAI_CHAT_MODEL","mock");
 const mock=vi.fn(async (_url:unknown,init:RequestInit)=>{
   const body=JSON.parse(String(init.body));
   expect(body.text.format.type).toBe("json_schema");
   expect(body.store).toBe(false);
   expect(body.input).not.toContain("example.com");
   return Response.json({object:"response",status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(drafts)}]}]});
 });
 vi.stubGlobal("fetch",mock);
 expect((await liveProvider.qualify(example)).score).toBe(70);
 mock.mockResolvedValueOnce(Response.json({object:"response",status:"incomplete",output:[]}));
 await expect(liveProvider.qualify(example)).rejects.toThrow();
 expect(mock).toHaveBeenCalledTimes(2);
});

it("persists a validated LIVE result under the session owner and reopens it without inference",async()=>{
 const insert=vi.fn().mockResolvedValue({error:null});
 const query={insert,update:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),
   select:vi.fn().mockReturnThis(),single:vi.fn()};
 from.mockReturnValue(query);
 rpc.mockResolvedValueOnce({data:"2026-12-25"}).mockResolvedValueOnce({data:"duplicate"});
 const qualify=vi.spyOn(liveProvider,"qualify").mockResolvedValue(validatedResult(example,drafts));
 try {
   const submission={module:"sales" as const,input:example,idempotency_key:"a".repeat(64)};
   const response=await processLive(submission,"owner",1);
   expect(response.status).toBe(201);
   const row=insert.mock.calls[0][0];
   expect(row).toMatchObject({user_id:"owner",ai_mode:"live",status:"needs_review",idempotency_key:"live:"+submission.idempotency_key});
   query.single.mockResolvedValue({data:row});
   const duplicate=await processLive(submission,"owner",1);
   expect(await duplicate.json()).toMatchObject({duplicate:true,run:{id:row.id}});
   expect(qualify).toHaveBeenCalledTimes(1);
 } finally {qualify.mockRestore();}
});
