import {describe,it,expect} from "vitest";
import {advance,start,slots,confirmationSchema,fixtureBooking,type Conversation} from "./core";
function proposal(language:"en"|"fr"="en"){
 let state=start(language);
 for(const answer of ["Demo A",language==="fr"?"site":"website","1"])state=advance(state,answer,[]).state;
 return state;
}
describe("typed receptionist",()=>{
 it("only advances on allowlisted synthetic inputs",()=>{
  const state=start("en");
  expect(advance(state,"Real Name",[]).state).toEqual(state);
  expect(advance(state,"FAQ",[]).message).toContain("fictional");
  expect(proposal().draft).toEqual({contact_alias:"Demo A",purpose:"website",starts_at:slots[0]});
 });
 it("will not save without exact confirmation",()=>{
  const state=proposal();
  expect(state.step).toBe("confirm");
  expect(advance(state,"yes",[]).booking).toBeUndefined();
  expect(advance(state,"confirm",[]).booking).toBeUndefined();
  expect(advance(state,"CONFIRM",[]).booking?.starts_at).toBe(slots[0]);
  expect(advance(state,"BACK",[]).state.step).toBe("slot");
 });
 it("supports French roleplay with independent confirmation",()=>{
  const state=proposal("fr");
  expect(advance(state,"CONFIRM",[]).booking).toBeUndefined();
  expect(advance(state,"CONFIRMER",[]).booking?.language).toBe("fr");
 });
 it("rejects occupied slots both at selection and confirmation",()=>{
  const state:Conversation={step:"slot",language:"en",draft:{contact_alias:"Demo B",purpose:"support"}};
  expect(advance(state,"1",[slots[0]]).state.step).toBe("slot");
  expect(advance(proposal(),"CONFIRM",[slots[0]]).booking).toBeUndefined();
 });
 it("validates the boundary and rejects tampering and duplicates",()=>{
  const p=advance(proposal(),"CONFIRM",[]).booking!;
  expect(confirmationSchema.safeParse({...p,starts_at:"2026-12-30T09:00:00Z"}).success).toBe(false);
  expect(confirmationSchema.safeParse({...p,user_id:"forged"}).success).toBe(false);
  expect(confirmationSchema.safeParse({...p,confirmation:undefined}).success).toBe(false);
  const row=fixtureBooking(p,[]);
  expect(row.source).toBe("simulated_text");
  expect(row.status).toBe("confirmed");
  expect(row).not.toHaveProperty("confirmation");
  expect(()=>fixtureBooking(p,[row])).toThrow("already booked");
 });
});
