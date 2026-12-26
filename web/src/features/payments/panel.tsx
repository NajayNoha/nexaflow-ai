"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {z} from "zod";
import {categories,currencies,merchants,rules,severities,incidentSchema,sample,classify,decide,identical,type Category,type Incident,type PaymentEvent} from "./core";

const key="nexaflow:payments:fixture:v1";
const money=(e:PaymentEvent)=>e.currency+" "+(e.amount_minor/100).toFixed(2);
async function request(method:string,body?:unknown){
 const res=await fetch("/api/payments",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||"Payment lab unavailable.");
 return data;
}
export function Payments({configured,signedIn}:{configured:boolean;signedIn:boolean}){
 if(configured&&!signedIn)return <><h1>Payment AI</h1><p className="alert info">SYNTHETIC · No gateway connection or real transactions.</p><Link className="button primary" href="/login">Sign in to open the simulator</Link></>;
 return <Lab key={String(signedIn)} local={signedIn}/>;
}
function Lab({local}:{local:boolean}){
 const [rows,setRows]=useState<Incident[]>([]);
 const [event,setEvent]=useState<PaymentEvent>();
 const [selected,select]=useState("");
 const [filter,setFilter]=useState("all");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(true);
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const data=z.array(incidentSchema).parse(local?await request("GET"):JSON.parse(localStorage.getItem(key)||"[]"));
    if(active){setRows(data);setEvent(sample());select(data[0]?.id??"");}
   }catch{if(active)setError("Events unavailable. Check storage and the payment migration.");}
   finally{if(active)setBusy(false);}
  }
  void load();
  return ()=>{active=false;};
 },[local]);
 const current=rows.find(r=>r.id===selected);
 const visible=rows.filter(r=>filter==="all"||filter===r.severity);
 function change(patch:Partial<PaymentEvent>){
  if(!event)return;
  const fresh=sample();
  setEvent({...event,...patch,event_id:fresh.event_id,reference:fresh.reference,timestamp:fresh.timestamp});
  setNotice("");setError("");
 }
 async function record(decision?:"reviewed"|"escalated"){
  if(!event)return;
  setBusy(true);setNotice("");setError("");
  try{
   let row:Incident,duplicate=false;
   if(decision&&current){
    row=local?incidentSchema.parse(await request("PATCH",{id:current.id,decision})):decide(current,decision);
   }else if(local){
    const res=await request("POST",event);
    row=incidentSchema.parse(res.row);duplicate=res.duplicate;
   }else{
    const prior=rows.find(r=>r.event.event_id===event.event_id);
    if(prior&&!identical(prior.event,event))throw Error("Event ID conflict.");
    duplicate=!!prior;
    row=prior??classify(event,"fixture");
   }
   const next=rows.some(r=>r.id===row.id)?rows.map(r=>r.id===row.id?row:r):[row,...rows];
   if(!local){
    if(next.length>100)throw Error("Browser history full. Clear fixtures in Settings.");
    localStorage.setItem(key,JSON.stringify(next));
   }
   setRows(next.slice(0,100));select(row.id);setFilter("all");
   setNotice(decision?"Review saved. No notification was sent.":duplicate?"Duplicate event. Opened the existing record.":"Synthetic event recorded.");
  }catch(e){setError(e instanceof z.ZodError?"Check the synthetic event fields.":e instanceof Error?e.message:"Action failed.");}
  finally{setBusy(false);}
 }
 return <>
  <div className="page-heading"><div><h1>Payment AI</h1><p>Classify simulated events and investigate failures.</p></div></div>
  <div className="alert info">Synthetic transaction data · {local?"LOCAL · MiniLM ranks approved checks":"FIXTURE · Fixed runbook order"} · DIRECT · No gateway or money movement.</div>
  {error&&<div role="alert" className="alert error">{error}</div>}
  {notice&&<div role="status" className="alert success">{notice}</div>}
  <div className="sales-layout invoice-layout payment-lab">
   <section className="panel form-panel">
    <h2>Event simulator</h2>
    {event&&<fieldset disabled={busy}>
     <label className="field">Scenario<select value={event.error_category} onChange={e=>{
      const next=sample(e.target.value as Category);
      change({error_category:next.error_category,event_type:next.event_type,diagnostic:next.diagnostic});
     }}>{categories.map(c=><option key={c} value={c}>{rules[c].label}</option>)}</select></label>
     <label className="field">Diagnostic signal<select value={event.diagnostic} onChange={e=>change({diagnostic:e.target.value})}>{rules[event.error_category].signals.map(x=><option key={x}>{x}</option>)}</select></label>
     <label className="field">Demo merchant<select value={event.merchant_alias} onChange={e=>change({merchant_alias:e.target.value as PaymentEvent["merchant_alias"]})}>{merchants.map(x=><option key={x}>{x}</option>)}</select></label>
     <div className="field-grid">
      <label className="field">Amount<select value={event.amount_minor} onChange={e=>change({amount_minor:Number(e.target.value)})}>{[4900,24900,125000].map(x=><option value={x} key={x}>{(x/100).toFixed(2)}</option>)}</select></label>
      <label className="field">Currency<select value={event.currency} onChange={e=>change({currency:e.target.value as PaymentEvent["currency"]})}>{currencies.map(x=><option key={x}>{x}</option>)}</select></label>
     </div>
     <p>{event.event_id} · {event.reference}</p>
     <div className="review-actions"><button className="button primary" onClick={()=>record()}>{busy?"Working…":rows.some(r=>r.event.event_id===event.event_id)?"Replay same event":"Analyze event"}</button>
     <button className="button secondary" onClick={()=>change({})}>New event ID</button></div>
    </fieldset>}
   </section>
   <section className="panel form-panel">
    {!current?<><h2>Incident details</h2><p>Analyze an event or select a saved record to see risk and next steps.</p></>:<Details key={current.id} row={current} busy={busy} record={record}/>}
   </section>
  </div>
  <section className="panel payment-history">
   <div className="table-header"><div><h2>Synthetic events</h2><p>{visible.length} of {rows.length} recent events · {rows.filter(r=>r.status==="needs_review").length} awaiting review</p></div>
    <label className="select-wrap">Severity<select value={filter} onChange={e=>{setFilter(e.target.value);select("");}}><option value="all">All severities</option>{severities.map(s=><option key={s}>{s}</option>)}</select></label></div>
   {!visible.length?<p className="form-panel">No matching events.</p>:<div className="table-scroll"><table><thead><tr><th>Event</th><th>Severity</th><th>Amount</th><th>Status</th><th>Details</th></tr></thead>
    <tbody>{visible.map(r=><tr key={r.id}><td><strong>{rules[r.event.error_category].label}</strong><br/>{r.event.merchant_alias} · {r.event.reference}</td>
     <td>{r.severity}</td><td>{money(r.event)}</td><td>{r.status.replace("_"," ")}</td><td><button disabled={busy} className="text-link" aria-label={"Open "+r.event.event_id} onClick={()=>{select(r.id);setNotice("");}}>Open</button></td></tr>)}</tbody>
   </table></div>}
  </section>
 </>;
}
function Details({row,busy,record}:{row:Incident;busy:boolean;record:(d:"reviewed"|"escalated")=>void}){
 const e=row.event,rule=rules[e.error_category];
 return <>
  <h2>{rule.label}</h2><p>{e.merchant_alias} · {money(e)} · {e.reference}</p>
  <p>{e.event_id} · {new Date(e.timestamp).toLocaleString()}</p>
  <div className={"alert "+(row.severity==="none"?"success":row.severity==="critical"?"error":"info")}>{row.severity.toUpperCase()} · {row.status.replace("_"," ")}</div>
  <p>{rule.summary}</p><p><strong>Signal</strong> {e.diagnostic}</p>
  {row.severity!=="none"&&<div className="result-section">
   <h3>Diagnostic checklist</h3>
   <p>{row.mode==="local"?"LOCAL · Ranked by signal similarity":"FIXTURE · Fixed order"}. These are hypotheses for the simulator.</p>
   {[row.first_check,1-row.first_check].map(i=><label className="payment-check" key={i}><input type="checkbox"/>{rule.checks[i]}</label>)}
  </div>}
  <p>{rule.next}</p>
  {row.status==="needs_review"&&<><div className="review-actions">
   {row.severity!=="critical"&&<button className="button primary" disabled={busy} onClick={()=>record("reviewed")}>Mark reviewed</button>}
   <button className="button secondary" disabled={busy} onClick={()=>record("escalated")}>Flag for escalation</button>
  </div><p>Final decision saved locally. No message is sent.</p></>}
 </>;
}
