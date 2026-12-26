import {z} from "zod";

export const aliases=["Demo A","Demo B","Demo C"] as const;
export const purposes=["website","automation","support"] as const;
export const slots=["2027-01-11T10:00:00.000Z","2027-01-11T14:00:00.000Z","2027-01-12T10:00:00.000Z"] as const;
export const languageSchema=z.enum(["en","fr"]);
export type Language=z.infer<typeof languageSchema>;
export const proposalSchema=z.strictObject({contact_alias:z.enum(aliases),purpose:z.enum(purposes),starts_at:z.enum(slots)});
export type Proposal=z.infer<typeof proposalSchema>;
export const confirmationSchema=proposalSchema.extend({language:languageSchema,confirmation:z.enum(["CONFIRM","CONFIRMER"])}).refine(
 p=>p.confirmation===(p.language==="fr"?"CONFIRMER":"CONFIRM"),{message:"Explicit confirmation required"}
);
export const bookingSchema=z.object({...proposalSchema.shape,id:z.uuid(),status:z.literal("confirmed"),source:z.literal("simulated_text"),created_at:z.iso.datetime({offset:true})});
export type Booking=z.infer<typeof bookingSchema>;
export const slotLabel=(slot:string)=>new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(slot))+" UTC";
export const purposeLabel=(purpose:Proposal["purpose"],language:Language)=>({
 website:language==="fr"?"Site web":"Website",
 automation:language==="fr"?"Automatisation":"Automation",
 support:language==="fr"?"Assistance":"Support"
})[purpose];

type Step="alias"|"purpose"|"slot"|"confirm";
export type Conversation={step:Step;draft:Partial<Proposal>;language:Language};
export const start=(language:Language):Conversation=>({step:"alias",draft:{},language});
export function prompt(state:Conversation){
 const fr=state.language==="fr";
 if(state.step==="alias")return fr?"Bonjour ! Je suis la réceptionniste simulée de NexaFlow Services (entreprise fictive). Entrez un alias fictif : Demo A, Demo B ou Demo C.":"Hello! I’m the simulated receptionist for NexaFlow Services (a fictional company). Enter a fictional alias: Demo A, Demo B or Demo C.";
 if(state.step==="purpose")return fr?"Quel est votre besoin ? Tapez site, automatisation ou assistance.":"What can we help with? Type website, automation or support.";
 if(state.step==="slot")return fr?"Choisissez un créneau : tapez 1, 2 ou 3.":"Choose a demo slot: type 1, 2 or 3.";
 const p=proposalSchema.parse(state.draft);
 return fr?`Confirmez ${p.contact_alias} — ${purposeLabel(p.purpose,"fr")} — ${slotLabel(p.starts_at)}. Tapez CONFIRMER, ou RETOUR pour modifier le créneau.`:`Confirm ${p.contact_alias} — ${purposeLabel(p.purpose,"en")} — ${slotLabel(p.starts_at)}. Type CONFIRM, or BACK to change the slot.`;
}
type Reply={state:Conversation;message?:string;booking?:z.infer<typeof confirmationSchema>};
export function advance(state:Conversation,input:string,unavailable:readonly string[]):Reply{
 const fr=state.language==="fr", raw=input.trim(), value=raw.toLowerCase();
 const next=(step:Step,draft=state.draft):Reply=>({state:{...state,step,draft}});
 const reject=(message:string):Reply=>({state,message});
 if(value==="faq"||value==="help"||value==="aide")return reject(fr?"NexaFlow Services est fictive : sites web, automatisation et assistance. Démonstrations de 30 minutes. Aucun paiement ni rendez-vous réel.":"NexaFlow Services is fictional: websites, automation and support. Demo sessions are 30 minutes. No payment or real appointment.");
 if(state.step==="alias"){
  const alias=aliases.find(a=>a.toLowerCase()===value);
  return alias?next("purpose",{contact_alias:alias}):reject(fr?"Utilisez uniquement Demo A, Demo B ou Demo C.":"Use only Demo A, Demo B or Demo C.");
 }
 if(state.step==="purpose"){
  const choices:Record<string,Proposal["purpose"]>=fr?{site:"website",automatisation:"automation",assistance:"support"}:{website:"website",automation:"automation",support:"support"};
  const purpose=Object.hasOwn(choices,value)?choices[value]:undefined;
  return purpose?next("slot",{...state.draft,purpose}):reject(fr?"Choisissez site, automatisation ou assistance.":"Choose website, automation or support.");
 }
 if(state.step==="slot"){
  const slot=/^[123]$/.test(value)?slots[Number(value)-1]:undefined;
  if(!slot)return reject(fr?"Choisissez 1, 2 ou 3.":"Choose 1, 2 or 3.");
  if(unavailable.includes(slot))return reject(fr?"Ce créneau est déjà réservé dans votre démo.":"This slot already has a simulated booking in your workspace.");
  return next("confirm",{...state.draft,starts_at:slot});
 }
 if(value===(fr?"retour":"back"))return next("slot",{contact_alias:state.draft.contact_alias,purpose:state.draft.purpose});
 const parsed=confirmationSchema.safeParse({...state.draft,language:state.language,confirmation:raw});
 if(!parsed.success)return reject(fr?"Tapez exactement CONFIRMER pour enregistrer, ou RETOUR.":"Type exactly CONFIRM to save, or BACK.");
 if(unavailable.includes(parsed.data.starts_at))return {state:{...state,step:"slot"},message:fr?"Créneau indisponible.":"Slot unavailable."};
 return {state,booking:parsed.data};
}

export function fixtureBooking(payload:unknown,rows:readonly Booking[]):Booking{
 const p=confirmationSchema.parse(payload);
 if(rows.some(row=>row.starts_at===p.starts_at))throw Error("This demo slot is already booked.");
 return bookingSchema.parse({contact_alias:p.contact_alias,purpose:p.purpose,starts_at:p.starts_at,id:crypto.randomUUID(),created_at:new Date().toISOString(),status:"confirmed",source:"simulated_text"});
}
