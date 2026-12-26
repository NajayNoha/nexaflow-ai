"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {z} from "zod";
import {examples,priorities,recordSchema,ticket,triage,type SupportRecord} from "./triage";

const key="nexaflow:support:fixture:v1";
export function Inbox({model,signedIn,blocked,live,n8n}:{model:string;signedIn:boolean;blocked:string;live:boolean;n8n:boolean}){
 const [rows,setRows]=useState<SupportRecord[]>([]);
 const [input,setInput]=useState({subject:"",message:""});
 const [filter,setFilter]=useState("all");
 const [selected,select]=useState("");
 const [storageError,setStorageError]=useState(false);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const item=rows.find(r=>r.id===selected);
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const raw=signedIn?await (await fetch("/api/support")).json():JSON.parse(localStorage.getItem(key)||"[]");
    const data=z.array(recordSchema).parse(raw);
    if(active)setRows(data);
   }catch{if(active){setStorageError(true);setError("Inbox unavailable. Check storage and the Support migration.");}}
   finally{if(active)setBusy(false);}
  }
  void load();
  return ()=>{active=false;};
 },[signedIn]);
 async function save(decision?:"approved"|"rejected",draft?:string){
  setError("");setBusy(true);
  try{
   let row:SupportRecord;
   const cleaned=decision?item!.input:ticket.parse(input);
   if(signedIn){
    const res=await fetch("/api/support",{method:decision?"PATCH":"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify(decision?{id:item!.id,decision,draft}:{input:cleaned,mode:live?"live":"fixture",workflow:n8n?"n8n":"direct"})});
    const body=await res.json();
    if(!res.ok)throw new Error(body.error);
    row=recordSchema.parse(body);
   }else if(decision){
    row=recordSchema.parse({...item,status:decision,result:{...item!.result,draft}});
   }else{
    if(blocked||live||n8n)throw new Error("Sign in to use the configured workflow.");
    row=rows.find(r=>JSON.stringify(r.input)===JSON.stringify(cleaned))??recordSchema.parse({
     id:crypto.randomUUID(),input:cleaned,result:triage(cleaned),status:"needs_review",created:new Date().toISOString(),mode:"fixture",workflow:"direct"
    });
   }
   const next=[row,...rows.filter(r=>r.id!==row.id)];
   if(!signedIn){
    if(next.length>100)throw new Error("Local inbox full (100 tickets).");
    localStorage.setItem(key,JSON.stringify(next));
   }
   setRows(next);select(row.id);setFilter("all");
  }catch(e){setError(e instanceof z.ZodError?e.issues[0].message:e instanceof Error?e.message:"Triage failed.");}
  finally{setBusy(false);}
 }
 return <>
  <div className="page-heading"><div><h1>Support AI</h1><p>Classify requests and review replies. No messages are sent.</p></div></div>
  <div className="alert info">{live?model?"LIVE · Local Ollama · "+model:"LIVE · OpenAI may incur charges":"FIXTURE · Fixed rules, no AI calls"} · {n8n?"N8N":"DIRECT"} · Synthetic tickets only</div>
  {(error||blocked)&&<div className="alert error" role="alert">{error||blocked} {!signedIn&&blocked&&<Link className="text-link" href="/login">Sign in</Link>}</div>}
  <div className="sales-layout">
   <div className="panel form-panel">
    <h2>New ticket</h2>
    <label className="field">Synthetic example<select value="" onChange={e=>{setInput(examples[Number(e.target.value)]);select("");setError("");}}>
     <option disabled value="">Choose a ticket</option>{examples.map((x,i)=><option key={i} value={i}>{x.subject}</option>)}
    </select></label>
    <form onSubmit={e=>{e.preventDefault();void save();}}>
     <label className="field">Subject<input required maxLength={140} value={input.subject} onChange={e=>setInput({...input,subject:e.target.value})}/></label>
     <label className="field">Message<textarea rows={5} required maxLength={2000} value={input.message} onChange={e=>setInput({...input,message:e.target.value})}/></label>
     <button className="button primary" disabled={busy||!!blocked||storageError}>{busy?"Working…":"Triage ticket"}</button>
    </form>
    <div className="result-section"><h2>Inbox</h2>
     <label className="field">Priority<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All priorities</option>{priorities.map(p=><option key={p}>{p}</option>)}</select></label>
     {!rows.some(r=>filter==="all"||r.result.priority===filter)&&<p>No matching tickets.</p>}
     {rows.filter(r=>filter==="all"||r.result.priority===filter).map(r=><button className="button secondary full ticket-row" key={r.id} disabled={busy} onClick={()=>select(r.id)}>{r.input.subject} · {r.result.priority} · {r.status.replace("_"," ")}</button>)}
    </div>
   </div>
   <div className="panel form-panel">{!item?<p>Choose an inbox ticket or triage a synthetic example to review the result.</p>:<>
    <h2>{item.input.subject}</h2><p>{item.input.message}</p>
    <div className="result-section"><strong>{item.result.priority.toUpperCase()} · {item.result.category}</strong>
     <p>{item.mode.toUpperCase()} · {item.workflow.toUpperCase()} · {item.status.replace("_"," ")}</p>
     <p>{item.result.summary}</p><p>{item.result.reasoning}</p><blockquote className="evidence">{item.result.evidence}</blockquote>
     {item.result.escalation&&<div className="alert error">Escalation required · {item.result.escalation}</div>}
     <p>{item.result.next}</p>
    </div>
    <form key={item.id+item.status} onSubmit={e=>{
     e.preventDefault();const form=new FormData(e.currentTarget);
     const action=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
     void save(action.value==="approve"?"approved":"rejected",String(form.get("draft")));
    }}>
     <label className="field">Reply draft<textarea name="draft" rows={6} required maxLength={1200} defaultValue={item.result.draft} readOnly={item.status!=="needs_review"}/></label>
     {item.status==="needs_review"&&<div className="review-actions"><button disabled={busy} value="approve" className="button primary">Approve draft</button><button disabled={busy} value="reject" className="button secondary">Reject</button></div>}
    </form>
   </>}</div>
  </div>
 </>;
}
