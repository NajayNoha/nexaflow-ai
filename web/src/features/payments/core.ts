import {z} from "zod";

export const categories=["timeout","authentication_failure","declined","duplicate_callback","invalid_test_signature","success"] as const;
export const severities=["critical","high","medium","low","none"] as const;
export type Category=typeof categories[number];
export const merchants=["Atlas Demo","Rif Sandbox","Souss Test"] as const;
export const currencies=["MAD","EUR","USD"] as const;
type Rule={
 label:string; severity:typeof severities[number]; summary:string;
 checks:[string,string]; signals:[string,string]; next:string
};
export const rules:Record<Category,Rule>={
 timeout:{
  label:"Payment timeout",severity:"high",summary:"The response deadline expired. The simulated payment outcome is unknown.",
  signals:["Response arrived after the deadline","No callback in the event log"],
  checks:["Compare response latency with the configured deadline in the test trace.","Look for a missing callback in the synthetic event log and compare its reference."],
  next:"Flag the unresolved outcome for reconciliation. Do not repeat the payment."
 },
 authentication_failure:{
  label:"3DS authentication failure",severity:"medium",summary:"The simulated authentication flow did not complete.",
  signals:["Challenge window expired","Return page did not load"],
  checks:["Check whether the challenge expired before completion in the test timeline.","Inspect the return page route and navigation history in the demo."],
  next:"Record the failed stage for the integration team. Never request authentication codes."
 },
 declined:{
  label:"Declined",severity:"low",summary:"A decline was recorded. The event does not establish an issuer decision reason.",
  signals:["Decline code not mapped","Currency differs from scenario"],
  checks:["Compare the simulated decline code with the fixture response mapping.","Verify the configured currency against the selected test scenario."],
  next:"Document the simulated decline without guessing the customer's financial circumstances."
 },
 duplicate_callback:{
  label:"Duplicate callback",severity:"medium",summary:"The simulator reports repeated delivery of a callback.",
  signals:["Repeated delivery in the log","Acknowledgement arrived late"],
  checks:["Compare repeated delivery timestamps and event IDs in the synthetic log.","Compare acknowledgement latency with the simulated delivery timeout."],
  next:"Verify that only one local record exists for this event ID."
 },
 invalid_test_signature:{
  label:"Invalid test signature",severity:"critical",summary:"The simulator marked this notification as untrusted.",
  signals:["Test environment mismatch","Fixture payload changed"],
  checks:["Confirm the test environment label matches the selected demo profile.","Compare the payload version with the original synthetic fixture."],
  next:"Keep the event isolated and escalate it for review. Do not treat it as successful."
 },
 success:{
  label:"Success",severity:"none",summary:"The simulator reported success. No incident was raised.",
  signals:["Successful completion","Completion recorded"],
  checks:["Confirm the simulated completion status.","Compare the synthetic reference with the original example."],
  next:"No escalation required."
 }
};
export const eventSchema=z.strictObject({
 event_id:z.string().regex(/^SIM-[A-P]{16}$/),
 timestamp:z.iso.datetime(),
 reference:z.string().regex(/^DEMO-\*{4}-[A-P]{4}$/),
 merchant_alias:z.enum(merchants),
 amount_minor:z.number().int().min(1).max(99999999),
 currency:z.enum(currencies),
 event_type:z.enum(["failed","notification","completed"]),
 error_category:z.enum(categories),
 diagnostic:z.string().max(80)
}).superRefine((e,ctx)=>{
 const c=e.error_category;
 const expected=c==="success"?"completed":c==="duplicate_callback"||c==="invalid_test_signature"?"notification":"failed";
 if(e.event_type!==expected||!rules[c].signals.includes(e.diagnostic)||e.reference!=="DEMO-****-"+e.event_id.slice(-4))
  ctx.addIssue({code:"custom",message:"Use matching synthetic event fields only."});
});
export type PaymentEvent=z.infer<typeof eventSchema>;
export function sample(category:Category="timeout",signal=0):PaymentEvent{
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>String.fromCharCode(65+x%16)).join("");
 return eventSchema.parse({
  event_id:"SIM-"+id,timestamp:new Date().toISOString(),reference:"DEMO-****-"+id.slice(-4),
  merchant_alias:merchants[0],amount_minor:24900,currency:"MAD",error_category:category,
  event_type:category==="success"?"completed":category==="duplicate_callback"||category==="invalid_test_signature"?"notification":"failed",
  diagnostic:rules[category].signals[signal]
 });
}
export const incidentSchema=z.object({
 id:z.uuid(),event:eventSchema,severity:z.enum(severities),mode:z.enum(["fixture","local"]),
 first_check:z.union([z.literal(0),z.literal(1)]),
 status:z.enum(["needs_review","reviewed","escalated","no_action"]),
 created_at:z.string(),reviewed_at:z.string().nullable()
}).refine(row=>row.severity===rules[row.event.error_category].severity&&
 (row.status==="no_action")===(row.event.error_category==="success")&&
 (row.status!=="reviewed"||row.severity!=="critical"));
export type Incident=z.infer<typeof incidentSchema>;
export function classify(raw:PaymentEvent,mode:Incident["mode"],first=0):Incident{
 const event=eventSchema.parse(raw),severity=rules[event.error_category].severity;
 return incidentSchema.parse({id:crypto.randomUUID(),event,severity,mode,first_check:first,
  status:severity==="none"?"no_action":"needs_review",created_at:new Date().toISOString(),reviewed_at:null});
}
export function decide(row:Incident,decision:"reviewed"|"escalated"){
 if(row.status!=="needs_review")throw Error("This event is already final.");
 if(row.severity==="critical"&&decision!=="escalated")throw Error("Critical incidents require escalation.");
 return incidentSchema.parse({...row,status:decision,reviewed_at:new Date().toISOString()});
}
export function identical(a:PaymentEvent,b:PaymentEvent){
 return JSON.stringify(eventSchema.parse(a))===JSON.stringify(eventSchema.parse(b));
}
export function rankChecks(vectors:number[][]){
 const [signal,...checks]=z.array(z.array(z.number().finite()).length(384)).length(3).parse(vectors);
 const scores=checks.map(c=>c.reduce((sum,n,i)=>sum+n*signal[i],0));
 return scores[1]>scores[0]?1:0;
}
