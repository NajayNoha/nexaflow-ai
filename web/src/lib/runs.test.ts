import {describe,it,expect} from "vitest";
import {qualifyFixture,example} from "@/features/sales/fixture";
import {salesInputSchema} from "@/features/sales/schema";
import {applyReview,makeRun,parseStoredRuns} from "./runs";
const input={...example};
const run=()=>makeRun({module:"sales",input,idempotency_key:"a".repeat(64)},"browser","44444444-4444-4444-8444-444444444444",new Date().toISOString());
describe("fixture qualification",()=>{
 it("does not invent decision maker and uses deterministic score",()=>{
  const result=qualifyFixture(input);expect(result.score).toBe(70);expect(result.unknowns.some(x=>x.includes("not supplied"))).toBe(true);
  expect(result.observations[0].claim).toBe(input.observations);
  expect(result.score).toEqual(Object.values(result.score_breakdown).reduce((a,b)=>a+b,0));
 });
 it("rejects non-web URL and short observation",()=>{
  expect(salesInputSchema.safeParse({...input,website:"file:///etc/passwd"}).success).toBe(false);
  expect(salesInputSchema.safeParse({...input,observations:"abc"}).success).toBe(false);
 });
 it("limits scores even with complete contact",()=>expect(qualifyFixture({...input,contact:"Fictional purchasing lead"}).score).toBeLessThanOrEqual(100));
});
describe("run state and persistence",()=>{
 it("creates an honestly labeled fixture run",()=>{const r=run();expect(r.status).toBe("needs_review");expect(r.ai_mode).toBe("fixture");expect(r.storage).toBe("browser");});
 it("approves edited draft once, rejects another review",()=>{const draft={decision:"approved" as const,email_subject:"Edited",email_draft:"Draft",linkedin_draft:"Hello"};const r=applyReview(run(),draft);expect(r.status).toBe("approved");expect(r.result.email_subject).toBe("Edited");expect(()=>applyReview(r,draft)).toThrow();});
 it("recovers safely from malformed local storage",()=>{expect(parseStoredRuns("not json")).toEqual([]);expect(parseStoredRuns(JSON.stringify([run()]))).toHaveLength(1);});
});
