"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {z} from "zod";
import {MessageCircle,CalendarDays,ShieldCheck} from "lucide-react";
import {advance,aliases,bookingSchema,fixtureBooking,prompt,purposeLabel,slotLabel,slots,start,type Booking,type Conversation,type Language} from "./core";

const storageKey="nexaflow:voice:fixture:v1";
const readFixture=()=>z.array(bookingSchema).parse(JSON.parse(localStorage.getItem(storageKey)||"[]"));
async function request(method:string,body?:unknown){
 const res=await fetch("/api/voice/bookings",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||"Booking unavailable.");
 return data;
}
export function Voice({configured,signedIn}:{configured:boolean;signedIn:boolean}){
 if(configured&&!signedIn)return <><h1>Voice AI</h1><p className="alert info">SIMULATED · Text receptionist only. No live voice or real bookings.</p><Link className="button primary" href="/login">Sign in to use demo bookings</Link></>;
 return <Receptionist key={String(signedIn)} local={signedIn}/>;
}
function Receptionist({local}:{local:boolean}){
 const [rows,setRows]=useState<Booking[]>([]);
 const [conversation,setConversation]=useState<Conversation>();
 const [language,setLanguage]=useState<Language>("en");
 const [input,setInput]=useState("");
 const [reply,setReply]=useState("");
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const data=local?z.array(bookingSchema).parse(await request("GET")):readFixture();
    if(active)setRows(data);
   }catch{if(active)setError("Booking history unavailable. Check storage or the Voice migration, then reload.");}
   finally{if(active)setLoading(false);}
  }
  void load();
  return()=>{active=false;};
 },[local]);
 const fr=language==="fr";
 async function send(e:FormEvent){
  e.preventDefault();
  if(!conversation||busy||!input.trim())return;
  setError("");setNotice("");setReply("");setInput("");
  const result=advance(conversation,input,rows.map(r=>r.starts_at));
  setConversation(result.state);
  if(result.message)setReply(result.message);
  if(!result.booking)return;
  setBusy(true);
  try{
   let record:Booking,next:Booking[];
   if(local){
    record=bookingSchema.parse(await request("POST",result.booking));
    next=[record,...rows];
   }else{
    const latest=readFixture();
    record=fixtureBooking(result.booking,latest);
    next=[record,...latest];
    localStorage.setItem(storageKey,JSON.stringify(next));
   }
   setRows(next);setConversation(undefined);setNotice(fr?"Réservation simulée enregistrée. Aucun rendez-vous réel.":"Simulated booking saved. No real appointment was made.");
  }catch(e){
   setError(e instanceof Error?e.message:"Booking failed.");
   try{setRows(local?z.array(bookingSchema).parse(await request("GET")):readFixture());}catch{/* Keep explicit error if history unavailable. */}
  }finally{setBusy(false);}
 }
 function stop(){
  setConversation(undefined);setInput("");setReply("");setError("");setNotice(fr?"Session arrêtée. Aucun brouillon enregistré.":"Session stopped. No draft was saved.");
 }
 return <>
  <div className="page-heading"><div><h1>Voice AI</h1><p>Practice receptionist intake and review confirmed demo bookings.</p></div><span className="module-status available">Text simulation</span></div>
  <div className="alert info"><ShieldCheck size={18}/><div><strong>SIMULATED · Text receptionist, not live voice</strong><p>{local?"Owner-scoped Supabase history":"Browser-only fixture history"} · No microphone, model call, calendar or notifications. Use only the fictional aliases.</p></div></div>
  {error&&<div className="alert error" role="alert">{error}</div>}
  {notice&&<div className="alert success" role="status">{notice}</div>}
  <div className="sales-layout voice-layout">
   <section className="panel form-panel">
    <div className="panel-heading between"><div><h2>Receptionist session</h2><p>NexaFlow Services · Fictional company</p></div><span className="module-icon cyan"><MessageCircle size={22}/></span></div>
    {!conversation?<><label className="field">Conversation language<select value={language} onChange={e=>setLanguage(e.target.value as Language)}><option value="en">English</option><option value="fr">Français</option></select></label>
      <button className="button primary" disabled={loading||!!error} onClick={()=>{setConversation(start(language));setNotice("");setReply("");setInput("");}}>Start text session</button>
      <p className="form-foot">A typed roleplay with fixed answers; nothing is recorded.</p></>:<>
      <div className="review-actions"><span className="module-status available">{fr?"Session active":"Session active"}</span><button className="button secondary" disabled={busy} onClick={stop}>Stop session</button></div>
      <div className="voice-message" aria-live="polite"><strong>{fr?"Réceptionniste (simulation)":"Receptionist (simulation)"}</strong><p>{prompt(conversation)}</p>{reply&&<p>{reply}</p>}</div>
      <form onSubmit={send}><label className="field">{fr?"Votre réponse":"Your reply"}<input autoComplete="off" maxLength={80} value={input} onChange={e=>setInput(e.target.value)} required disabled={busy}/></label>
       <button className="button primary full" disabled={!input.trim()||busy} type="submit">{busy?"Saving…":fr?"Envoyer":"Send reply"}</button></form>
      <p className="form-foot">{fr?"Tapez FAQ pour les informations sur l’entreprise.":"Type FAQ for company information."}</p>
    </>}
   </section>
   <section className="panel form-panel">
    <div className="panel-heading between"><div><h2>Demo availability</h2><p>Fixed scenario dates · 30-minute slots · UTC</p></div><span className="module-icon blue"><CalendarDays size={22}/></span></div>
    {slots.map((s,i)=><div className="voice-slot" key={s}><div><strong>{i+1}. {slotLabel(s)}</strong><small>Fictional appointment</small></div><span className={"module-status "+(!rows.some(r=>r.starts_at===s)?"available":"")}>{rows.some(r=>r.starts_at===s)?"Booked":"Available"}</span></div>)}
    <div className="result-section"><h3>Intake summary</h3><p>Alias: {conversation?.draft.contact_alias??"—"}</p><p>Purpose: {conversation?.draft.purpose?purposeLabel(conversation.draft.purpose,language):"—"}</p><p>Slot: {conversation?.draft.starts_at?slotLabel(conversation.draft.starts_at):"—"}</p><p className="form-foot">Allowed aliases: {aliases.join(", ")}. Confirmation is required before saving.</p></div>
   </section>
  </div>
  <section className="panel form-panel voice-history"><h2>Confirmed simulated bookings</h2>
   {loading?<p>Loading history…</p>:rows.length?<div className="table-scroll"><table><thead><tr><th>Demo alias</th><th>Purpose</th><th>Slot (UTC)</th><th>Status</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.contact_alias}</td><td>{purposeLabel(row.purpose,language)}</td><td>{slotLabel(row.starts_at)}</td><td>Confirmed · simulated</td></tr>)}</tbody></table></div>:<p>No confirmed bookings yet.</p>}
  </section>
 </>;
}
