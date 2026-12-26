import { LuIcons } from "./module-icons";
export const modules = [
  {id:"sales",name:"Sales AI",description:"Qualify B2B leads and draft tailored outreach.",icon:LuIcons.sales,theme:"green",status:"fixture",summary:"Lead qualification · Draft review"},
  {id:"support",name:"Support AI",description:"Triage requests and prioritize customer issues.",icon:LuIcons.support,theme:"blue",status:"fixture",summary:"Ticket triage · Escalation"},
  {id:"documents",name:"Document AI",description:"Extract invoice fields and flag inconsistencies.",icon:LuIcons.documents,theme:"purple",status:"fixture",summary:"Data extraction · Validation"},
  {id:"knowledge",name:"Knowledge AI",description:"Answer questions from a cited knowledge base.",icon:LuIcons.knowledge,theme:"amber",status:"fixture",summary:"Semantic search · Source citations"},
  {id:"payments",name:"Payment AI",description:"Analyze synthetic payment incidents safely.",icon:LuIcons.payments,theme:"rose",status:"fixture",summary:"Incident review · Diagnostics"},
  {id:"voice",name:"Voice AI",description:"Capture requests and confirm demo bookings.",icon:LuIcons.voice,theme:"cyan",status:"fixture",summary:"Receptionist · Demo bookings"},
] as const;
export type ModuleId=(typeof modules)[number]["id"];

