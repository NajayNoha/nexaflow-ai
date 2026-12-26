import {it,expect} from "vitest";
import {categories,classify,decide,eventSchema,identical,rankChecks,sample,type Category} from "./core";
it.each<[Category,string]>([["timeout","high"],["authentication_failure","medium"],["declined","low"],["duplicate_callback","medium"],["invalid_test_signature","critical"],["success","none"]])("classifies %s",(category,expected)=>{
 const r=classify(sample(category),"fixture");
 expect(r.severity).toBe(expected);
 expect(r.status).toBe(category==="success"?"no_action":"needs_review");
});
it("rejects sensitive fields, forged signals and inconsistent outcomes",()=>{
 const e=sample();
 for(const patch of [{pan:"redacted"},{cvv:"xxx"},{otp:"xxx"},{event_id:"1234567890123456"},{diagnostic:"OTP: redacted"},{reference:"DEMO-****-1234"},{event_type:"completed"},{merchant_alias:"unlisted"},{amount_minor:1.5},{currency:"XXX"},{severity:"low"}]){
  expect(eventSchema.safeParse({...e,...patch}).success).toBe(false);
 }
});
it("preserves classification regardless of check ranking",()=>{
 for(const c of categories){
  const e=sample(c,1);
  expect(classify(e,"local",1).severity).toBe(classify(e,"fixture").severity);
  expect(identical(e,{...e})).toBe(true);
  expect(identical(e,{...e,amount_minor:1})).toBe(false);
 }
});
it("restricts final decisions",()=>{
 const critical=classify(sample("invalid_test_signature"),"fixture");
 expect(()=>decide(critical,"reviewed")).toThrow();
 expect(()=>decide(decide(critical,"escalated"),"reviewed")).toThrow();
 expect(()=>decide(classify(sample("success"),"fixture"),"escalated")).toThrow();
});
it("ranks only the two allowed checks and rejects invalid embeddings",()=>{
 const v=Array(384).fill(0);v[0]=1;
 expect(rankChecks([v,Array(384).fill(0),v])).toBe(1);
 expect(()=>rankChecks([[1],[1],[1]])).toThrow();
});
