import {describe,it,expect} from "vitest";
import {examples,extract,minor,validate,review,csv,type Invoice} from "./invoice";
const original=extract(examples[0][1]);
const row:Invoice={original,details:original,id:crypto.randomUUID(),status:"needs_review",mode:"fixture",origin:"text",created_at:new Date().toISOString(),fingerprint:"a".repeat(64)};
describe("invoice validation",()=>{
 it("extracts exact units",()=>{
  expect(validate(original)).toEqual({subtotal:125000,tax:25000,total:150000,errors:[]});
  expect(minor("1 123,45")).toBe(112345);
  expect(minor("0.10")!+minor("0.20")!).toBe(30);
 });
 it("finds the French mismatch",()=>{
  const f=extract(examples[1][1]);
  expect(f.number).toBe("R-12");
  expect(f.date).toBe("2026-12-12");
  expect(validate(f).errors).toEqual(["Subtotal plus tax must equal 120.00. Check the total."]);
 });
 it.each([[2,"Total"],[3,"MAD"],[4,"Invoice number"]] as const)("flags example %i",(n,issue)=>{
  expect(validate(extract(examples[n][1])).errors.join()).toContain(issue);
 });
 it("blocks invalid dates, ambiguous amounts and unsupported precision",()=>{
  expect(validate({...original,date:"2026-02-29"}).errors).toHaveLength(1);
  expect(extract(examples[0][1]+"\nTotal: 300").total).toBe("");
  for(const bad of ["-1","1.234","NaN","1,234.01","1e6","10000000000"])expect(minor(bad)).toBeNull();
 });
 it("blocks export and invalid approval until corrected",()=>{
  expect(()=>csv(row)).toThrow();
  expect(()=>review(row,{...original,tax:"0"},"approved")).toThrow();
  const rejected=review(row,original,"rejected");
  expect(()=>csv(rejected)).toThrow();
  expect(()=>review(rejected,original,"approved")).toThrow();
 });
 it("escapes spreadsheet formulas, commas and quotes",()=>{
  const output=csv(review(row,{...original,supplier:'=BAD("a,b")',number:"+01"},"approved"));
  expect(output).toContain(`"'=BAD(""a,b"")"`);
  expect(output).toContain(`"'+01"`);
  expect(output).toContain('"1250.00","250.00","1500.00"');
 });
});
