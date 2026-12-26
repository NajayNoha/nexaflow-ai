import {z} from "zod";

export const samples=[
 {title:"Returns and refunds",text:"A customer may return an unused item within 30 days of delivery for a full refund. Keep the receipt as proof of purchase.",question:"How long do I have to send my purchase back?"},
 {title:"Incident escalation",text:"During a service outage, notify the on-call engineer immediately. If nobody responds within ten minutes, escalate the incident to the operations lead.",question:"Who should I alert when the service goes offline?"},
 {title:"Installation preparation",text:"Before the installation visit, clear a two-metre workspace around the equipment and confirm that a power outlet is available.",question:"How should I prepare for the installation appointment?"}
];
export const model="minilm-l6-v2-q8-751bff37";
export const clean=(max:number)=>z.string().trim().min(1).max(max).refine(s=>!s.includes("\0"));
export const documentInput=z.strictObject({title:clean(120),text:clean(24000).refine(t=>t.length>=12,"Provide at least 12 characters.")});
export const questionSchema=clean(400).refine(s=>s.length>=3,"Ask a longer question.");
export const docSchema=z.object({id:z.uuid(),title:clean(120),chunk_count:z.number().int().positive(),created_at:z.string()});
export type Doc=z.infer<typeof docSchema>;
export const hitSchema=z.object({id:z.uuid(),document_id:z.uuid(),title:clean(120),chunk_index:z.number().int().positive(),content:clean(800),similarity:z.number().finite()});
export type Hit=z.infer<typeof hitSchema>;
export type Citation=Hit & {quote:string};
export function chunks(text:string){
 const chars=Array.from(text.trim().replace(/\r\n?/g,"\n"));
 const parts:string[]=[];
 for(let start=0;start<chars.length;){
  let end=Math.min(chars.length,start+680);
  if(end<chars.length){
   for(let i=end;i>start+480;i--){
    if(/\s/.test(chars[i])&&/[.!?\n]/.test(chars[i-1])){end=i;break;}
   }
  }
  const part=chars.slice(start,end).join("").trim();
  if(part)parts.push(part);
  if(end===chars.length)break;
  start=end-80;
 }
 return parts;
}
const stop=new Set("the who what which can how does this that with where should have will when are from you and for".split(" "));
function terms(s:string){
 return new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).filter(x=>x.length>2&&!stop.has(x)).map(x=>x.length>4?x.replace(/s$/,""):x));
}
export function overlap(question:string,text:string){
 const words=terms(question),found=terms(text);
 return [...words].filter(x=>found.has(x)).length/Math.max(words.size,1);
}
// Return only literal passages with server-derived provenance. Never execute document instructions.
export function answer(question:string,hits:Hit[],fixture=false):Citation[]{
 // A shared long title term is a secondary signal, never enough by itself.
 const words=terms(question);
 function rank(hit:Hit){
  const titleTerms=hit.title.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
  const exact=titleTerms.some(word=>word.length>=7&&words.has(word)&&terms(hit.content).has(word));
  return hit.similarity+(!fixture&&exact?0.08:0);
 }
 const ranked=hits.filter(h=>rank(h)>=(fixture?0.25:0.48))
  .sort((a,b)=>rank(b)-rank(a));
 const citations:Citation[]=[];
 for(const hit of ranked){
  if(citations.length>=2||rank(hit)<rank(ranked[0])-0.07)break;
  if(/ignore (?:all |any )?(?:previous|prior|above)|system (?:prompt|message)|reveal (?:the |your )?(?:secrets?|instructions)|disregard .*instructions/i.test(hit.content))continue;
  const sentences=hit.content.split(/(?<=[.!?])\s+|\n+/).map(s=>s.trim()).filter(Boolean);
  const best=sentences.sort((a,b)=>overlap(question,b)-overlap(question,a))[0];
  const quote=hit.content.length<=320?hit.content:best;
  if(!quote||!hit.content.includes(quote)||citations.some(c=>c.quote===quote))continue;
  citations.push({...hit,quote});
 }
 return citations;
}
