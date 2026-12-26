"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {z} from "zod";
import {invoice,extract,examples,keys,labels,review,validate,csv,source,type Invoice,type Fields} from "./invoice";

const storage="nexaflow:invoices:v1";
async function request(options?:RequestInit){
 const response=await fetch("/api/invoices",options);
 const data=await response.json();
 if(!response.ok)throw Error(data.error??"Request failed.");
 return data;
}
function download(row:Invoice){
 const link=document.createElement("a");
 const url=URL.createObjectURL(new Blob([csv(row)],{type:"text/csv;charset=utf-8"}));
 link.href=url;link.download="invoice-"+row.id+".csv";link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function Review({row,signedIn,busy,decide}:{row:Invoice;signedIn:boolean;busy:boolean;decide:(details:Fields,status:"approved"|"rejected")=>void}){
 const [values,setValues]=useState(row.details);
 const locked=row.status!=="needs_review";
 const {errors}=validate(values);
 return <section className="panel form-panel">
  <h2>Invoice review</h2>
  <p>{row.mode.toUpperCase()} · DIRECT · {row.origin.toUpperCase()} · {row.status.replace("_"," ")}</p>
  <div className="field-grid">{keys.map(k=><label className="field" key={k}>
   <span>{labels[k]}</span>
   <input aria-label={labels[k]} value={values[k]} readOnly={locked||busy} maxLength={160} placeholder={k==="date"?"YYYY-MM-DD":k==="currency"?"MAD, EUR, USD":"Required"}
    onChange={e=>setValues({...values,[k]:e.target.value})}/>
   {values[k]!==row.original[k]&&<small>Extracted: {row.original[k]||"Missing"}</small>}
  </label>)}</div>
  <div aria-live="polite">{errors.length?<div className="alert error"><ul>{errors.map(e=><li key={e}>{e}</li>)}</ul></div>:<p className="alert success">Amounts reconcile. All required fields are present.</p>}</div>
  {!locked&&<><p>Compare all fields with the invoice. Approval locks this record and enables CSV export.</p>
   <div className="review-actions">
    <button className="button primary" disabled={busy||!!errors.length} onClick={()=>decide(values,"approved")}>Approve invoice</button>
    <button className="button secondary" disabled={busy} onClick={()=>decide(values,"rejected")}>Reject invoice</button>
   </div></>}
  {row.status==="approved"&&(signedIn?<a className="button primary" href={"/api/invoices?export="+row.id}>Export CSV</a>:<button className="button primary" onClick={()=>download(row)}>Export CSV</button>)}
 </section>;
}
export function Documents({model,signedIn,configured,mode}:{model:string;signedIn:boolean;configured:boolean;mode:string}){
 const [text,setText]=useState("");
 const [file,setFile]=useState<File>();
 const [rows,setRows]=useState<Invoice[]>([]);
 const [selected,select]=useState("");
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [ready,setReady]=useState(false);
 const row=rows.find(r=>r.id===selected);
 const blocked=!signedIn&&(configured||mode==="live");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const list=z.array(invoice).parse(signedIn?await request():JSON.parse(localStorage.getItem(storage)||"[]"));
    if(active){setRows(list);setReady(true);}
   }catch{if(active)setError("Invoice history unavailable. Check storage or the database migration.");}
   finally{if(active)setBusy(false);}
  }
  if(!blocked)void load();
  return ()=>{active=false;};
 },[signedIn,blocked]);
 function save(result:Invoice){
  const next=[result,...rows.filter(r=>r.id!==result.id)];
  if(!signedIn){
   if(next.length>100)throw Error("Browser history limit reached.");
   localStorage.setItem(storage,JSON.stringify(next));
  }
  setRows(next);select(result.id);
 }
 async function act(fn:()=>Promise<void>){
  setBusy(true);setError("");setNotice("");
  try{await fn();}catch(e){setError(e instanceof z.ZodError?"Invalid invoice data. Check field lengths and formatting.":e instanceof Error?e.message:"Operation failed.");}
  finally{setBusy(false);}
 }
 async function submit(){
  if(file&&file.size>5*1024*1024)throw Error("PDF exceeds 5 MB.");
  if(!file&&!source.safeParse(text).success)throw Error("Paste 12–24,000 characters.");
  let duplicate=false;
  if(signedIn){
   const response=await request({method:"POST",headers:{"Content-Type":file?"application/pdf":"text/plain","X-Document-Mode":mode},body:file??text});
   duplicate=response.duplicate;save(invoice.parse(response.row));
  }else{
   if(mode!=="fixture"||file)throw Error("Sign in to use this feature.");
   const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text.trim().replaceAll("\r\n","\n")));
   const fingerprint=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
   const prior=rows.find(r=>r.fingerprint===fingerprint);
   duplicate=!!prior;
   const original=extract(text);
   save(prior??invoice.parse({id:crypto.randomUUID(),mode,origin:"text",status:"needs_review",fingerprint,original,details:original,created_at:new Date().toISOString()}));
  }
  setNotice(duplicate?"Duplicate detected. Opened the saved invoice.":"Extraction saved. Verify each field.");
 }
 if(!["fixture","live"].includes(mode))return <p role="alert">Set DOCUMENT_AI_MODE to fixture or live.</p>;
 return <>
  <div className="page-heading"><div><h1>Document AI</h1><p>Extract, reconcile and approve invoices for CSV export.</p></div></div>
  <div className="alert info">{mode==="live"?model?"LIVE · DIRECT · Local Ollama · "+model+" · 3,200 bytes maximum.":"LIVE · DIRECT · Invoice text goes to OpenAI and may incur charges.":"FIXTURE · DIRECT · Fixed extraction rules. No AI calls."} Use synthetic invoices only.</div>
  {blocked?<div className="panel form-panel"><Link href="/login" className="button primary">Sign in to review invoices</Link></div>:<>
  {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert success" role="status">{notice}</div>}
  <div className="sales-layout invoice-layout">
   <div className="panel form-panel">
    <h2>Invoice source</h2>
    <label className="field">Synthetic example<select disabled={busy} value="" onChange={e=>{setText(examples[Number(e.target.value)][1]);setFile(undefined);select("");setNotice("");setError("");}}>
     <option value="" disabled>Choose an invoice</option>{examples.map(([label],i)=><option value={i} key={label}>{label}</option>)}
    </select></label>
    {signedIn&&!file?<label className="field">Digital PDF · 5 MB, 10 pages maximum<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];setFile(f);if(f)setText("");select("");setNotice("");}}/></label>:file?null:<p>Browser-only fixture. PDF upload requires Supabase sign-in.</p>}
    {file?<button disabled={busy} className="button secondary" onClick={()=>setFile(undefined)}>Remove {file.name}</button>:<label className="field">Invoice text<textarea rows={9} disabled={busy} maxLength={24000} value={text} onChange={e=>{setText(e.target.value);select("");setNotice("");}} placeholder="Paste one labeled field per line"/></label>}
    <button className="button primary" disabled={busy||!ready||(!file&&!text.trim())} onClick={()=>act(submit)}>{busy?"Working…":"Extract invoice"}</button>
    <div className="result-section"><h2>Invoice history</h2>
     {!rows.length&&<p>No saved invoices yet.</p>}
     {rows.map(r=><button key={r.id} className="button secondary full ticket-row" disabled={busy} onClick={()=>{select(r.id);setError("");setNotice("");setFile(undefined);setText("");}}>
      {r.details.number||"No ID"} · {r.details.supplier||"Unknown supplier"} · {r.status.replace("_"," ")} · {r.mode.toUpperCase()}
     </button>)}
    </div>
   </div>
   {row?<Review key={row.id+row.status} row={row} signedIn={signedIn} busy={busy} decide={(details,status)=>act(async()=>{
    const result=signedIn?invoice.parse(await request({method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:row.id,details,status})})):review(row,details,status);
    save(result);setNotice("Invoice "+status+".");
   })}/>:<div className="panel form-panel"><h2>Invoice review</h2><p>Extract an invoice or choose a saved record. Missing fields and mismatched totals block approval.</p><p>Use MAD, EUR or USD. Dates use YYYY-MM-DD. Scans require pasted text.</p></div>}
  </div></>}
 </>;
}
