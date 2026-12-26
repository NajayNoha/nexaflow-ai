import { type SalesInput, salesInputSchema,salesResultSchema,type SalesResult } from "./schema";
// Deterministic demonstration logic, NOT an AI inference engine.
export const example:SalesInput={
 company:"Atlas Fluid Systems (fictional)", sector:"Industrial HVAC",city:"Casablanca",website:"https://example.com",
 observations:"Synthetic observation: service descriptions are brief; no visible request-a-quote form. The mobile navigation is difficult to explore.",
 service:"Corporate website redesign and lead capture",contact:"",
};
export const examples = [example,
 {...example,company:"Rif Construction (fictional)",sector:"Construction",city:"Tanger",observations:"Synthetic observation: the quote form is missing on mobile."},
 {...example,company:"Souss Énergie (fictional)",sector:"Electrical engineering",city:"Agadir",observations:"Synthetic observation: the company lists three offices and their opening hours."}
];
export function qualificationFacts(input:SalesInput) {
 const fit= /hvac|construction|engineer|industr|électric|electrical|energy|climat|maintenance/i.test(input.sector);
 const need= /brief|quote|navigation|outdated|slow|missing|form|mobile|seo|devis|absent|ancien|lent|obsol/i.test(input.observations);
 const project= /website|web|crm|automati|seo|site|digital|lead|refonte/i.test(input.service);
 const score_breakdown={sector_fit:fit?25:10,evidence:need?25:0,contact:input.contact?15:0,project_fit:project?20:10};
 const score=Object.values(score_breakdown).reduce((sum,v)=>sum+v,0);
 return {score_breakdown,score,unknowns:[...(!input.contact?["Decision-maker and contact details not supplied."]:[]),"Need and purchasing intent not independently verified.","Budget, timing, and decision process unknown."],
 };
}
export function qualifyFixture(raw:SalesInput):SalesResult {
 const input=salesInputSchema.parse(raw);
 return salesResultSchema.parse({
 summary:`${input.company} — ${input.sector}, ${input.city}. Qualification by deterministic demo rules; source text has not been independently verified.`,
 observations:[{claim:input.observations,evidence_ref:"Supplied observation",certainty:"user_supplied"}],
 ...qualificationFacts(input),suggested_services:[input.service], email_subject:`Proposition digitale — ${input.company}`.slice(0,200),
 email_draft:`Bonjour,\n\nJe me permets de vous contacter au sujet de ${input.company}. Après avoir pris connaissance des informations disponibles, je pense qu'il pourrait être intéressant d'échanger autour de votre présence digitale.\n\nJe propose notamment : ${input.service}.\n\nSeriez-vous disponible pour un court échange afin de mieux comprendre vos besoins ?\n\nBien cordialement,\nNohayla Najay`,
 linkedin_draft:`Bonjour, je souhaitais échanger avec vous au sujet de ${input.company} et de vos éventuels besoins en matière de solutions digitales. Seriez-vous disponible pour un court échange ?`,
 next_action:"Verify the observation and decision-maker before reviewing the outreach draft. No message is sent."
 });
}
