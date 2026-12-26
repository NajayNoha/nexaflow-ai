"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {z} from "zod";
import {answer,chunks,docSchema,documentInput,overlap,samples,type Citation,type Doc} from "./core";

async function api(suffix="",options?:RequestInit){
 const res=await fetch("/api/knowledge"+suffix,options);
 const body=await res.json();
 if(!res.ok)throw Error(body.error??"Knowledge request failed.");
 return body;
}
type Entry=Doc & {text?:string};
const storage="nexaflow:knowledge:fixture:v1";
export function Knowledge({configured,signedIn}:{configured:boolean;signedIn:boolean}){
 const [docs,setDocs]=useState<Entry[]>([]);
 const [title,setTitle]=useState("");
 const [text,setText]=useState("");
 const [file,setFile]=useState<File>();
 const [question,setQuestion]=useState("");
 const [result,setResult]=useState<Citation[]>();
 const [busy,setBusy]=useState("Loading library…");
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 const blocked=configured&&!signedIn;
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const items=signedIn?z.array(docSchema).parse(await api()):z.array(docSchema.extend({text:z.string()})).parse(JSON.parse(localStorage.getItem(storage)||"[]"));
    if(active){setDocs(items);setReady(true);}
   }catch{if(active)setError("Library unavailable. Check storage or the Knowledge migration.");}
   finally{if(active)setBusy("");}
  }
  if(!blocked)void load();
  return ()=>{active=false;};
 },[signedIn,blocked]);
 function save(next:Entry[]){
  if(!signedIn)localStorage.setItem(storage,JSON.stringify(next));
  setDocs(next);
 }
 async function act(label:string,fn:()=>Promise<void>){
  setBusy(label);setNotice("");setError("");setResult(undefined);
  try{await fn();}catch(e){setError(e instanceof Error?e.message:"Operation failed.");}
  finally{setBusy("");}
 }
 async function index(){
  if(file&&file.size>(file.name.toLowerCase().endsWith(".pdf")?5242880:96000))throw Error("File exceeds the upload limit.");
  let doc:Entry,duplicate=false;
  if(signedIn){
   const response=await api("",{method:"POST",headers:{"Content-Type":file?.name.toLowerCase().endsWith(".pdf")?"application/pdf":"text/plain","X-Title":encodeURIComponent(title.trim())},body:file??text});
   doc=docSchema.parse(response.doc);duplicate=response.duplicate;
  }else{
   const parsed=documentInput.safeParse({title,text});
   if(!parsed.success)throw Error("Enter a title and at least 12 characters.");
   const prior=docs.find(d=>d.text===parsed.data.text);
   duplicate=!!prior;
   doc=prior??{...parsed.data,id:crypto.randomUUID(),created_at:new Date().toISOString(),chunk_count:chunks(text).length};
  }
  save([doc,...docs.filter(d=>d.id!==doc.id)]);
  setNotice(duplicate?"Duplicate detected. Existing document retained.":"Indexed "+doc.title+" · "+doc.chunk_count+" passages.");
  setTitle("");setFile(undefined);setText("");
 }
 async function ask(){
  if(signedIn){
   const data=await api("?action=ask",{method:"POST",headers:{"Content-Type":"text/plain"},body:question});
   setResult(data.citations);
  }else{
   const hits=docs.flatMap(doc=>chunks(doc.text!).map((content,i)=>({id:doc.id+"-"+i,document_id:doc.id,title:doc.title,content,chunk_index:i+1,similarity:overlap(question,doc.title+" "+content)})));
   setResult(answer(question,hits,true));
  }
 }
 const disabled=!!busy||!ready;
 return <>
  <div className="page-heading"><div><h1>Knowledge AI</h1><p>Search your library and verify answers against the original passages.</p></div></div>
  <div className="alert info">{configured?"LOCAL · DIRECT · MiniLM semantic search with Supabase pgvector. Answers quote indexed text.":"FIXTURE · Browser keyword matching only. No semantic embeddings."} Use synthetic documents only.</div>
  {blocked?<Link className="button primary" href="/login">Sign in to open your library</Link>:<>
   {error&&<div role="alert" className="alert error">{error}</div>}
   {(busy||notice)&&<div role="status" className="alert info">{busy||notice}</div>}
   <div className="sales-layout invoice-layout knowledge">
    <section className="panel form-panel">
     <h2>Add a document</h2>
     <label className="field">Synthetic example<select disabled={disabled} value="" onChange={e=>{
      const sample=samples[Number(e.target.value)];setTitle(sample.title);setText(sample.text);setFile(undefined);
      setQuestion(signedIn?sample.question:sample.title);setNotice("");setResult(undefined);setError("");
     }}><option disabled value="">Choose a policy</option>{samples.map((s,i)=><option key={i} value={i}>{s.title}</option>)}</select></label>
     <label className="field">Document title<input disabled={disabled} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
     {signedIn&&!file&&<label className="field">Upload TXT, Markdown or digital PDF<input type="file" disabled={disabled} accept=".txt,.md,.pdf" onChange={e=>{
      const f=e.target.files?.[0];if(f){setFile(f);setText("");setTitle(f.name.slice(0,120));}
     }}/></label>}
     {file?<button className="button secondary" disabled={disabled} onClick={()=>setFile(undefined)}>Remove {file.name}</button>:<label className="field">Document text<textarea rows={6} maxLength={24000} value={text} disabled={disabled} onChange={e=>setText(e.target.value)}/></label>}
     <p>Up to 24,000 characters{signedIn?" · PDFs up to 5 MB and 10 pages":""}. Indexed passages are saved.</p>
     <button className="button primary" disabled={disabled||!title.trim()||(!file&&!text.trim())} onClick={()=>act("Indexing…",index)}>Index document</button>
     <div className="result-section"><h2>Document library</h2>
      {!docs.length&&<p>No documents indexed yet.</p>}
      {docs.map(d=><div key={d.id} className="library-entry"><div><strong>{d.title}</strong><p>Indexed · {d.chunk_count} {d.chunk_count===1?"passage":"passages"}</p></div>
       <button className="button secondary" aria-label={"Delete "+d.title} disabled={disabled} onClick={()=>{
        if(confirm("Delete this document and all its indexed passages?"))void act("Removing…",async()=>{
         if(signedIn)await api("?id="+d.id,{method:"DELETE"});
         save(docs.filter(x=>x.id!==d.id));setNotice("Document removed.");
        });
       }}>Delete</button></div>)}
     </div>
    </section>
    <section className="panel form-panel">
     <h2>Ask your library</h2>
     <label className="field">Question<textarea rows={3} maxLength={400} disabled={disabled} value={question} onChange={e=>{setQuestion(e.target.value);setResult(undefined);}}/></label>
     <button className="button primary" disabled={disabled||!docs.length||question.trim().length<3} onClick={()=>act("Searching…",ask)}>Find answer</button>
     <div className="result-section" aria-live="polite">
      {result===undefined?<p>Index a policy, then ask a question to see the supporting text.</p>:!result.length?<p>Insufficient evidence in your library. Try a different question or add a relevant document.</p>:<>
       <h3>Answer from your sources</h3>
       {result.map((c,i)=><div key={c.id}><p className="evidence">“{c.quote}” [{i+1}]</p>
        <details><summary>[{i+1}] {c.title} · Passage {c.chunk_index}</summary>
         <p>{c.content}</p><small>{signedIn?"Cosine similarity":"Keyword overlap"} · {c.similarity.toFixed(3)}</small>
        </details></div>)}
      </>}
     </div>
    </section>
   </div>
  </>}
 </>;
}
