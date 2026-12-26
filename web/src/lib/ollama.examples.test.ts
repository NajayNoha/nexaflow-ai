import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import {examples as leads} from "@/features/sales/fixture";
import {liveProvider} from "@/features/sales/live";
import {examples as tickets} from "@/features/support/triage";
import {analyze} from "@/features/support/provider";
import {examples as invoices,extract} from "@/features/documents/invoice";
import {liveExtract} from "@/features/documents/server";

vi.mock("server-only",()=>({}));

// Opt in explicitly. Uses loopback and built-in fictional inputs only.
describe.runIf(process.env.TEST_OLLAMA==="1")("local Ollama examples",()=>{
  beforeAll(()=>vi.stubEnv("AI_PROVIDER","ollama"));
  afterAll(()=>vi.unstubAllEnvs());

  for(const lead of leads){
    it(lead.company,async()=>{
      const result=await liveProvider.qualify(lead);
      expect(lead.observations).toContain(result.observations[0].claim);
      expect(result.email_draft).toMatch(/bonjour/i);
      expect(result.linkedin_draft.trim().length).toBeGreaterThan(10);
    },35000);
  }
  for(const ticket of tickets){
    it(ticket.subject,async()=>{
      const result=await analyze(ticket);
      expect(!!result.escalation).toBe(["Checkout outage","Unknown login"].includes(ticket.subject));
      expect(result.draft.trim().length).toBeGreaterThan(10);
      if(ticket.subject==="Invoice copy") expect(result.category).toBe("billing");
    },35000);
  }
  for(const [label,text] of invoices){
    it(label,async()=>{
      expect(await liveExtract(text)).toEqual(extract(text));
    },35000);
  }
});
