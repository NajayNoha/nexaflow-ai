import {z} from "zod";

export const labels={
 supplier:"Supplier",number:"Invoice number",date:"Invoice date",currency:"Currency",
 subtotal:"Subtotal",tax:"Tax",total:"Total"
};
export type Field=keyof typeof labels;
export const keys=Object.keys(labels) as Field[];
const value=z.string().trim().max(160).refine(x=>!/\p{Cc}/u.test(x));
export const fields=z.strictObject({supplier:value,number:value,date:value,currency:value,subtotal:value,tax:value,total:value});
export type Fields=z.infer<typeof fields>;
export const source=z.string().trim().min(12).max(24000);
export const invoice=z.object({
 id:z.uuid(),fingerprint:z.string().regex(/^[a-f0-9]{64}$/),mode:z.enum(["fixture","live"]),
 origin:z.enum(["pdf","text"]),original:fields,details:fields,
 status:z.enum(["needs_review","approved","rejected"]),created_at:z.string()
});
export type Invoice=z.infer<typeof invoice>;

const patterns:Record<Field,RegExp>={
 supplier:/^(?:supplier|vendor|fournisseur|émetteur)/i,
 number:/^(?:invoice\s*(?:number|no\.?|#|id)|facture\s*(?:n[°ºo]\.?|#)|numéro de facture)/i,
 date:/^(?:invoice date|date de facture|date)/i,
 currency:/^(?:currency|devise)/i,
 subtotal:/^(?:subtotal|sub-total|total ht|montant ht|sous-total)/i,
 tax:/^(?:tax|vat|tva)(?:\s*\(?\d+(?:[.,]\d+)?%\)?)?/i,
 total:/^(?:grand total|total ttc|total due|amount due|total(?!\s+ht\b))/i,
};
export function extract(text:string):Fields{
 const lines=source.parse(text).split(/\r?\n/).map(l=>l.trim());
 const found:Record<string,string>={};
 for(const key of keys){
  const values=new Set<string>();
  for(const line of lines){
   const pattern=patterns[key];
   if(!pattern.test(line))continue;
   const rest=line.replace(pattern,"");
   if(!/^(?:\s|:)/.test(rest))continue;
   const raw=rest.replace(/^\s*:?\s*/,"").replace(/\s+/g," ");
   if(raw&&raw.length<=160)values.add(raw);
  }
  found[key]=values.size===1?[...values][0]:"";
 }
 return normalize(fields.parse(found));
}
export function normalize(raw:Fields){
 const f=fields.parse(raw);
 f.date=f.date.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,"$3-$2-$1");
 const currencies=new Set(f.currency?[f.currency.toUpperCase()]:[]);
 for(const k of ["subtotal","tax","total"] as const){
  f[k]=f[k].replace(/^[a-z]{3}\s+|\s+[a-z]{3}$/gi,c=>{currencies.add(c.trim().toUpperCase());return "";});
 }
 f.currency=currencies.size===1?[...currencies][0]:"";
 return f;
}
export function minor(raw:string){
 const match=/^(\d{1,10}|\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,3})(?:[.,](\d{1,2}))?$/.exec(raw);
 if(!match)return null;
 const whole=match[1].replace(/\s/g,"");
 return whole.length<=10?Number(whole)*100+Number((match[2]??"").padEnd(2,"0")):null;
}
export function validate(f:Fields){
 const errors=keys.filter(k=>!f[k].trim()).map(k=>labels[k]+" is missing or ambiguous.");
 if(f.currency&&!["MAD","EUR","USD"].includes(f.currency))errors.push("Use MAD, EUR or USD.");
 if(f.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(f.date)||!Number.isFinite(Date.parse(f.date))||new Date(f.date).toISOString().slice(0,10)!==f.date))
  errors.push("Enter a valid date in YYYY-MM-DD format.");
 const subtotal=minor(f.subtotal),tax=minor(f.tax),total=minor(f.total);
 if(subtotal===null||tax===null||total===null){
  if(f.subtotal&&f.tax&&f.total)errors.push("Use non-negative amounts with up to two decimal places.");
 }else if(subtotal+tax!==total)errors.push("Subtotal plus tax must equal "+((subtotal+tax)/100).toFixed(2)+". Check the total.");
 return {errors,subtotal,tax,total};
}
export function review(row:Invoice,raw:Fields,status:"approved"|"rejected"){
 if(row.status!=="needs_review")throw Error("Already reviewed.");
 const details=normalize(raw);
 if(status==="approved"&&validate(details).errors.length)throw Error("Resolve validation errors before approval.");
 return invoice.parse({...row,details,status});
}
export function csv(row:Invoice){
 const f=fields.parse(row.details),v=validate(f);
 if(row.status!=="approved"||v.errors.length)throw Error("Approval required.");
 const quote=(x:string)=>'"'+(/^[\s\uFEFF]*[=+@-]/.test(x)?"'":"")+x.replaceAll('"','""')+'"';
 const cells=keys.map(k=>["subtotal","tax","total"].includes(k)?(minor(f[k])!/100).toFixed(2):f[k]);
 return "\uFEFF"+[Object.values(labels),cells].map(line=>line.map(quote).join(",")).join("\r\n")+"\r\n";
}
export const examples=[
 ["Balanced","Supplier: Atlas Demo\nInvoice number: NF-100\nInvoice date: 2026-12-10\nCurrency: MAD\nSubtotal: 1250.00\nTax: 250.00\nTotal: 1500.00"],
 ["Totals mismatch","Fournisseur : Rif Démo\nFacture N° : R-12\nDate : 12/12/2026\nDevise : EUR\nTotal HT : 100,00\nTVA : 20,00\nTotal TTC : 125,00"],
 ["Missing total","Vendor: Demo Electric\nInvoice #: EL-03\nDate: 2026-12-03\nCurrency: USD\nSubtotal: 350\nVAT: 0"],
 ["Unsupported currency","Supplier: Test Supply\nInvoice number: TS-42\nDate: 2026-12-15\nCurrency: JPY\nSubtotal: 300\nTax: 30\nTotal: 330"],
 ["Missing invoice ID","Supplier: Sample Works\nDate: 2026-12-01\nCurrency: MAD\nSubtotal: 0.10\nTax: 0.20\nTotal: 0.30"]
];
