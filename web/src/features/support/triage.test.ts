import {expect,it} from "vitest";
import {examples,ticket,triage} from "./triage";

const model={category:"general",priority:"low",summary:"Question",reasoning:"Routine",draft:"Thank you for your report."};
it.each([examples[1],examples[2],{subject:"Payment data exposed",message:"Customer records leaked."}])("overrides unsafe priority for $subject",input=>{
 const result=triage(input,{...model,evidence:input.subject});
 expect(result.priority).toBe("urgent");
 expect(result.escalation).toBeTruthy();
});
it("keeps normal tickets in the review queue",()=>{
 expect(triage(examples[0]).escalation).toBeNull();
 expect(triage(examples[3]).category).toBe("billing");
});
it("rejects invented evidence, unsafe replies, and malformed output",()=>{
 for(const output of [{},{...model,evidence:"fabricated"},{...model,evidence:"Delivery",draft:"Tell me your password"}])
  expect(()=>triage(examples[0],output)).toThrow();
});
it("rejects sensitive input",()=>{
 expect(ticket.safeParse({...examples[0],message:"My password is test"}).success).toBe(false);
});
