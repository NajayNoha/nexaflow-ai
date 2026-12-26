import { z } from "zod";
const text=(max:number)=>z.string().trim().max(max);
export const salesInputSchema=z.object({
  company:text(120).min(2,"Enter a company name."),
  sector:text(100).min(2,"Enter a sector."),
  city:text(100).min(2,"Enter a city."),
  website:text(500).refine(v=>!v||/^https?:\/\//i.test(v)&&URL.canParse(v),"Use an http(s) URL, or leave it blank."),
  observations:text(2000).min(12,"Add at least one observation (12 characters)."),
  service:text(150).min(3,"Enter your proposed service."),
  contact:text(120),
}).strict();
export type SalesInput=z.infer<typeof salesInputSchema>;
export const salesResultSchema=z.object({
  summary:z.string().max(500),
  observations:z.array(z.object({claim:z.string().max(2000),evidence_ref:z.string().max(100),certainty:z.literal("user_supplied")})).max(5),
  score_breakdown:z.object({sector_fit:z.number().int().min(0).max(25),evidence:z.number().int().min(0).max(35),contact:z.number().int().min(0).max(20),project_fit:z.number().int().min(0).max(20)}),
  score:z.number().int().min(0).max(100),
  suggested_services:z.array(z.string().max(200)).max(4),
  unknowns:z.array(z.string().max(200)).max(5),
  email_subject:z.string().max(200),
  email_draft:z.string().max(2000),
  linkedin_draft:z.string().max(1000),
  next_action:z.string().max(300),
}).strict();
export type SalesResult=z.infer<typeof salesResultSchema>;
