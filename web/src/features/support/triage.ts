import {z} from "zod";

export const examples = [
 {subject:"Delivery timing",message:"When can I expect my order to arrive?"},
 {subject:"Checkout outage",message:"Checkout is down for all customers. Nobody can place orders."},
 {subject:"Unknown login",message:"Someone accessed my account without permission."},
 {subject:"Invoice copy",message:"Could you send a copy of my invoice?"}
];
export const ticket=z.strictObject({
 subject:z.string().trim().min(3).max(140),
 message:z.string().trim().min(10).max(2000),
}).refine(v=>!/@|(?:\d[ -]?){8}|(?:password|otp|cvv|secret|token)\s*(?:is|:|=)\s*\S/i.test(v.subject+" "+v.message),
 "Remove contact details, credentials and long numbers.");
export type Ticket=z.infer<typeof ticket>;
export const priorities=["urgent","high","normal","low"] as const;
export const analysisSchema=z.strictObject({
 category:z.enum(["technical","billing","account","general"]),
 priority:z.enum(priorities),
 summary:z.string().trim().min(1).max(300),
 evidence:z.string().trim().min(3).max(240),
 reasoning:z.string().trim().min(1).max(350),
 draft:z.string().trim().min(1).max(1200).refine(v=>!/@|https?:|password|mot de passe|numéro de carte|otp\b|one.time|card (?:number|details)|cvv|security code|verification code|\bpin\b/i.test(v),"Remove requests for sensitive information."),
});
export const resultSchema=analysisSchema.extend({
 escalation:z.string().nullable(), next:z.string()
});
export const recordSchema=z.object({
 id:z.uuid(),input:ticket,result:resultSchema,status:z.enum(["needs_review","approved","rejected"]),
 mode:z.enum(["fixture","live"]),workflow:z.enum(["direct","n8n"]),created:z.string()
});
export type SupportRecord=z.infer<typeof recordSchema>;
export function triage(raw:Ticket,model?:unknown){
 const input=ticket.parse(raw);
 const text=input.subject+"\n"+input.message;
 const risks=[
  [/compromis|hack|pirat|unknown login|unauthori[sz]ed|without permission|account takeover|suspicious (?:login|access)|someone (?:accessed|logged)/i,"account","Possible account compromise"],
  [/expos|leak|stolen|fraud|card (?:data|details|number)|payment data|données bancaires/i,"billing","Possible payment or data exposure"],
  [/outage|panne|indisponible|\bdown\b|offline|unavailable|all (?:customers|users)|nobody can|broken checkout|checkout.{0,25}(?:fail|broken|not working)/i,"technical","Possible service outage"]
 ] as const;
 const risk=risks.find(([pattern])=>pattern.test(text));
 const category=risk?.[1]??(/billing|invoice|refund|charge|payment/i.test(text)?"billing":/login|password|account/i.test(text)?"account":/error|bug|checkout|crash/i.test(text)?"technical":"general");
 const analysis=analysisSchema.parse(model===undefined?{
   category,priority:/blocked|cannot|urgent/i.test(text)?"high":/suggestion|feedback/i.test(text)?"low":"normal",
   summary:input.subject,evidence:input.message.slice(0,200),
   reasoning:risk?.[2]??"Fixed keyword rules for "+category+" requests.",
   draft:risk?"Thank you for reporting this. We will prioritize a specialist review. Please avoid sharing sensitive information.":({
    general:"Thank you for reaching out. We can check your request and follow up with the next steps.",
    billing:"Thanks for your billing question. We can review the invoice or payment record through our secure support channel.",
    account:"Thank you for reaching out. Please use the official account recovery page if you need to restore access.",
    technical:"Thanks for reporting this. Could you describe the steps that led to the issue, without including private details?"
   })[category]
 }:model);
 if(!text.includes(analysis.evidence))throw new Error("Evidence missing");
 const escalation=risk?.[2]??(analysis.priority==="urgent"?"Urgent priority requires human review":null);
 return resultSchema.parse({...analysis,...(risk?{category,priority:"urgent",evidence:text.match(risk[0])![0],reasoning:risk[2]}:{}),
   escalation,next:escalation?"Escalate to a specialist before replying.":"Review the reply before use."});
}
