"use client";
import {useEffect,useState,type FormEvent,type ReactNode} from "react";
import {Briefing} from "./briefing";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {
  Activity, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight,
  CircleHelp, Clock3, Database, FileText, FlaskConical, GitBranch, LayoutGrid, LogIn, LogOut,
  Menu, Settings2, ShieldCheck, Sparkles, Workflow, X,
} from "lucide-react";
import {modules} from "@/lib/modules";
import {type SalesInput,salesInputSchema} from "@/features/sales/schema";
import {Payments} from "@/features/payments/panel";
import {Voice} from "@/features/voice/panel";
import {Knowledge} from "@/features/knowledge/panel";
import {Documents} from "@/features/documents/panel";
import {Inbox} from "@/features/support/inbox";
import {examples} from "@/features/sales/fixture";
import {type Run,type Review,applyReview,makeRun,parseStoredRuns,submissionFor} from "@/lib/runs";

const STORAGE_KEY="nexaflow:fixture-runs:v1";
const empty:SalesInput={company:"",sector:"",city:"",website:"",observations:"",service:"",contact:""};
const labels:Record<string,string>={overview:"Overview",sales:"Sales AI",support:"Support AI",documents:"Document AI",knowledge:"Knowledge AI",payments:"Payment AI",voice:"Voice AI",runs:"Run history",settings:"Settings",login:"Sign in"};
const urlFor=(s:string)=>s==="overview"?"/":"/"+s;
const statusTitle=(s:Run["status"])=>({queued:"Queued",running:"Running",needs_review:"Needs review",succeeded:"Succeeded",failed:"Failed",approved:"Approved",rejected:"Rejected"})[s];
const fmt=(s:string)=>new Date(s).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
function Status({status}:{status:Run["status"]}){return <span className={"status "+status}><span className="status-dot"/>{statusTitle(status)}</span>;}
function Empty({children,icon}:{children:ReactNode;icon?:ReactNode}){return <div className="empty"><span className="empty-icon">{icon||<Activity size={22}/>}</span>{children}</div>;}
function Mode({live,n8n}:{live:boolean;n8n:boolean}){return <span className="mode"><FlaskConical size={14}/> {live?"LIVE":"FIXTURE"} · {n8n?"N8N":"DIRECT"}</span>;}

type Props={model:string;documentMode:string;n8n:boolean;live:boolean;setupError:string;section:string;requestedRun?:string;configured:boolean;signedIn:boolean;initialRuns:Run[];databaseError:string};
export function Workspace({model,documentMode,n8n,live,setupError,section,requestedRun,configured,signedIn,initialRuns,databaseError}:Props){
 const salesError=setupError||(live&&n8n&&!model?"LIVE Sales requires DIRECT mode.":"");
 const [sample,setSample]=useState(0);
 const [runs,setRuns]=useState<Run[]>(initialRuns);
 const [ready,setReady]=useState(signedIn);
 const [menu,setMenu]=useState(false);
 const [input,setInput]=useState<SalesInput>(empty);
 const [selected,setSelected]=useState<string>();
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [filter,setFilter]=useState("all");
 const router=useRouter();

 useEffect(()=>{
  if(signedIn){const t=setTimeout(()=>{setRuns(initialRuns);setReady(true);},0);return()=>clearTimeout(t);}
  const t=setTimeout(()=>{try{setRuns(parseStoredRuns(localStorage.getItem(STORAGE_KEY)));}catch{/* local storage may be unavailable */}setReady(true);},0);
  return()=>clearTimeout(t);
 },[signedIn,initialRuns]);
 const save=(next:Run[])=>{
  setRuns(next);
  if(!signedIn){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));}catch{setNotice("Run created in this session; browser storage is unavailable.");}}
 };
 const chosen=runs.find(r=>r.id===selected)||runs.find(r=>r.id===requestedRun);
 const pending=runs.filter(r=>r.status==="needs_review").length;
 const reviewed=runs.filter(r=>r.status==="approved"||r.status==="rejected").length;
 
 const SalesModuleIcon=modules[0].icon;

 async function submit(e:FormEvent){
  e.preventDefault();setError("");setNotice("");
  if(salesError){setError(salesError);return;}
  if(!ready){setError("Workspace is still loading.");return;}
  const checked=salesInputSchema.safeParse(input);
  if(!checked.success){setError(checked.error.issues[0]?.message||"Check the input.");return;}
  setBusy(true);
  try{
   const submission=await submissionFor(checked.data);
   // Server-side live keys also depend on the active provider and model.
   const existing=!live&&runs.find(r=>r.ai_mode==="fixture"&&r.idempotency_key===(n8n?"n8n:":"")+submission.idempotency_key);
   if(existing){setSelected(existing.id);setNotice("Identical input already exists. Opened the existing run.");return;}
   if(signedIn){
    const response=await fetch("/api/runs",{method:"POST",headers:{"Content-Type":"application/json","X-Workflow":n8n?"n8n":"direct","X-Sales-Mode":live?"live":"fixture"},body:JSON.stringify(submission)});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Run failed.");
    const run=data.run as Run;save([run,...runs.filter(r=>r.id!==run.id)]);setSelected(run.id);
    setNotice(data.duplicate?"Opened existing database run.":"Qualification saved to your workspace.");
   }else{
    if(runs.length>=100)throw new Error("Local history limit reached. Clear fixture runs in Settings.");
    const run=makeRun(submission,"browser",crypto.randomUUID(),new Date().toISOString());save([run,...runs]);setSelected(run.id);
    setNotice("Fixture qualification saved. Review the draft below.");
   }
  }catch(e){setError(e instanceof Error?e.message:"Run failed.");}
  finally{setBusy(false);}
 }
 async function review(run:Run,body:Review){
  setBusy(true);setError("");setNotice("");
  try{
   let updated:Run;
   if(signedIn){
    const res=await fetch("/api/runs/"+run.id+"/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await res.json();if(!res.ok)throw new Error(data.error||"Review failed.");updated=data.run;
   }else updated=applyReview(run,body);
   save(runs.map(r=>r.id===updated.id?updated:r));setNotice("Review saved. No message was sent.");
  }catch(e){setError(e instanceof Error?e.message:"Review failed.");}finally{setBusy(false);}
 }
 async function logout(){const res=await fetch("/api/auth/logout",{method:"POST"});if(res.ok)router.refresh();}
 const nav=(id:string,title:string,Icon:typeof Workflow)=> <Link key={id} href={urlFor(id)} className={"nav-item "+(section===id?"is-active":"")} aria-current={section===id?"page":undefined} onClick={()=>{setMenu(false);setSelected(undefined);setError("");setNotice("");}}><Icon size={19} strokeWidth={1.8}/><span>{title}</span>{section===id&&<span className="nav-marker"/>}</Link>;
 return <div className="app-shell">
  {menu&&<button className="overlay" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
  <aside className={"sidebar "+(menu?"open":"")}>
   <Link className="brand" href="/"><span className="brand-mark"><Workflow size={24} strokeWidth={2}/></span><span><strong>NexaFlow</strong><small>AI AUTOMATION</small></span></Link>
   <div className="workspace-selector"><span className="workspace-avatar">N</span><span><strong>Nohayla&apos;s workspace</strong><small>Portfolio project</small></span></div>
   <nav className="nav" aria-label="Main navigation">
    <span className="nav-label">WORKSPACE</span>{nav("overview","Overview",LayoutGrid)}
    <span className="nav-label">AUTOMATION MODULES</span>
    {modules.map(m=>nav(m.id,m.name,m.icon))}
    <span className="nav-label">MANAGEMENT</span>{nav("runs","Run history",Activity)}{nav("settings","Settings",Settings2)}
   </nav>
   <div className="sidebar-bottom"><div className="system-info"><span className="live-dot"/><div><strong>Development workspace</strong><small>{signedIn?"Supabase storage":"Local fixture storage"}</small></div></div><div className="profile"><span className="profile-avatar">NN</span><div><strong>Nohayla Najay</strong><small>Developer workspace</small></div>{configured&&<Link href="/login" aria-label="Account"><LogIn size={17}/></Link>}</div></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="breadcrumb"><button className="mobile-menu" onClick={()=>setMenu(true)} aria-label="Open navigation"><Menu size={22}/></button><span>Workspace</span><ChevronRight size={15}/><strong>{labels[section]}</strong></div><div className="top-actions">{section==="voice"?<span className="mode">SIMULATED · TEXT</span>:section==="payments"?<span className="mode">{configured?"LOCAL":"FIXTURE"} · SYNTHETIC</span>:section==="knowledge"?<span className="mode">{configured?"LOCAL · pgvector":"FIXTURE · Keyword"}</span>:<Mode live={section==="documents"?documentMode==="live":live} n8n={section!=="documents"&&n8n}/>}<Link href="/settings" className="small-icon" aria-label="Setup help"><CircleHelp size={19}/></Link></div></header>
   <div className="content">
    {databaseError&&<div className="alert error">{databaseError}</div>}
    {section==="overview"&&<>
     <div className="page-heading"><div><div className="eyebrow"><span className="live-dot"/> DEVELOPMENT WORKSPACE</div><h1>Automation overview</h1><p>Build, test and review intelligent business workflows.</p></div><Link className="button primary" href="/sales"> <Sparkles size={17}/> New qualification <ArrowRight size={16}/></Link></div>
     {signedIn&&n8n&&<Briefing/>}
     <div className="welcome"><div className="welcome-content"><span className="welcome-label"><Workflow size={15}/> NEXAFLOW / FOUNDATION</span><h2>One workspace.<br/>Six ways to automate.</h2><p>Start with lead qualification, then connect AI providers and automation workflows as each module is implemented.</p><Link href="/sales" className="button light">Start Sales AI <ArrowRight size={16}/></Link></div><div className="flow-visual" aria-hidden="true"><div className="flow-orb orb-a"/><div className="flow-orb orb-b"/><div className="flow-node node-1"><FileText size={20}/><span>Input</span></div><span className="wire wire-1"/><div className="flow-node node-2"><Sparkles size={22}/><span>Process</span></div><span className="wire wire-2"/><div className="flow-node node-3"><ShieldCheck size={22}/><span>Review</span></div><div className="flow-caption"><span className="live-dot"/> HUMAN-IN-THE-LOOP</div></div></div>
     <div className="stats-grid">
      <Stat title="Sales runs" value={runs.length} icon={<Activity size={19}/>} detail={signedIn?"Database records":"Saved in this browser"}/>
      <Stat title="Sales to review" value={pending} icon={<Clock3 size={19}/>} detail="Waiting for your decision"/>
      <Stat title="Sales reviewed" value={reviewed} icon={<ShieldCheck size={19}/>} detail="Approved or rejected"/>
      <Stat title="Modules started" value="6 / 6" icon={<LayoutGrid size={19}/>} detail="Voice is text simulation"/>
     </div>
     <div className="section-heading"><div><h2>Automation modules</h2><p>Explore each business process and its current implementation status.</p></div></div>
     <div className="module-grid">{modules.map(m=><Link className="module-card" href={urlFor(m.id)} key={m.id}><div className="module-top"><span className={"module-icon "+m.theme}><m.icon size={23}/></span><span className={"module-status "+(m.status==="fixture"?"available":"")}>{m.status==="fixture"?(m.id==="voice"?"Text simulation":m.id==="payments"?"Synthetic events":m.id==="knowledge"?(configured?"Local search":"Keyword fixture"):m.id==="documents"?(documentMode==="live"?"LIVE mode":"Fixture ready"):setupError?"Setup required":live?"LIVE mode":"Fixture ready"):"Planned"}</span></div><h3>{m.name}</h3><p>{m.description}</p><div className="module-footer"><span>{m.summary}</span><ArrowUpRight size={16}/></div></Link>)}</div>
     <div className="section-heading"><div><h2>Recent Sales activity</h2><p>Runs executed in your current workspace.</p></div><Link className="text-link" href="/runs">View all <ArrowRight size={15}/></Link></div>
     <div className="panel activity-panel">{runs.length?<RunTable runs={runs.slice(0,4)}/>:<Empty><strong>No automation runs yet</strong><p>Run the fictional Sales example to see the result here.</p><Link className="button secondary" href="/sales">Try Sales AI <ArrowRight size={15}/></Link></Empty>}</div>
    </>}
    {section==="sales"&&<>
     <div className="page-heading"><div><div className="title-icon green"><SalesModuleIcon size={26}/></div><h1>Sales AI</h1><p>Qualify prospective businesses and prepare outreach for human review.</p></div><button className="button secondary" onClick={()=>{setInput(examples[sample]);setError("");setNotice("Fictional example loaded.");setSelected(undefined);}}> <FlaskConical size={16}/> Load fictional example</button></div>
     <label className="field">Synthetic example<select value={sample} onChange={e=>setSample(Number(e.target.value))}>{examples.map((x,i)=><option key={i} value={i}>{x.company}</option>)}</select></label>
     {salesError?<div role="alert" className="alert info">{salesError} {configured&&!signedIn&&<Link href="/login">Sign in</Link>}</div>:live?<div className="alert info">LIVE · {n8n?"N8N":"DIRECT"} · Synthetic data only. {model?"Local Ollama · "+model:"Qualification sends lead details and observations to OpenAI and may incur charges."} Verify drafts before review. No site is fetched or message sent.</div>:<div className="alert info"><FlaskConical size={18}/><div><strong>Deterministic fixture workflow</strong><p>Processes supplied observations using fixed rules. No website fetch, real AI call or message delivery. Use fictional data only.</p></div></div>}
     {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert success" role="status"><Check size={18}/>{notice}</div>}
     <div className="sales-layout">
      <form className="panel form-panel" onSubmit={submit}><div className="panel-heading"><h2>Lead details</h2><p>Provide the context used to evaluate the opportunity.</p></div><div className="field-grid">
       <Field label="Company name" value={input.company} onChange={v=>setInput({...input,company:v})} placeholder="Atlas Fluid Systems" required />
       <Field label="Industry / sector" value={input.sector} onChange={v=>setInput({...input,sector:v})} placeholder="Industrial HVAC" required/>
       <Field label="City" value={input.city} onChange={v=>setInput({...input,city:v})} placeholder="Casablanca" required/>
       <Field label="Website (optional)" value={input.website} onChange={v=>setInput({...input,website:v})} placeholder="https://example.com"/>
      </div><Field label="Supplied website observations" value={input.observations} onChange={v=>setInput({...input,observations:v})} placeholder="Describe supplied fictional observations, not assumptions..." multiline required maxLength={2000}/><Field label="Proposed service" value={input.service} onChange={v=>setInput({...input,service:v})} placeholder="Website redesign and lead capture" required/><Field label="Contact information (optional, fictional)" value={input.contact} onChange={v=>setInput({...input,contact:v})} placeholder="Fictional role / contact alias"/><button type="submit" className="button primary full" disabled={busy||!ready||!!salesError}><Sparkles size={18}/>{busy?"Processing…":live?model?"Qualify with Ollama":"Qualify with OpenAI":"Qualify lead"}<ArrowRight size={17}/></button><p className="form-foot"><ShieldCheck size={14}/> Draft only · No messages are sent</p></form>
      <div>{chosen?<Result key={chosen.id+chosen.status} run={chosen} busy={busy} onReview={body=>review(chosen,body)}/>:<div className="panel result-placeholder"><Empty icon={<Sparkles size={26}/>}><strong>Qualification result</strong><p>Load an example or fill in the form, then qualify the lead to view the evidence, scoring breakdown and draft.</p></Empty></div>}</div>
     </div>
    </>}
    {section==="runs"&&<>
     <div className="page-heading"><div><h1>Run history</h1><p>Track saved automation results and their review status.</p></div><Link className="button primary" href="/sales"><Sparkles size={16}/> New run</Link></div>
     <div className="panel"><div className="table-header"><div><h2>Sales runs</h2><Link href="/support">Open Support inbox</Link><p>{runs.length} saved in {signedIn?"Supabase":"this browser"}</p></div><label className="select-wrap"><span className="sr-only">Filter status</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="needs_review">Needs review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label></div>{runs.filter(r=>filter==="all"||r.status===filter).length?<RunTable runs={runs.filter(r=>filter==="all"||r.status===filter)}/>:<Empty><strong>No matching runs</strong><p>New results will appear here when you qualify a lead.</p></Empty>}</div>
    </>}
    {section==="support"&&<Inbox model={model} key={String(signedIn)} signedIn={signedIn} blocked={setupError} live={live} n8n={n8n}/>}
    {section==="documents"&&<Documents model={model} signedIn={signedIn} configured={configured} mode={documentMode}/>}
    {section==="knowledge"&&<Knowledge configured={configured} signedIn={signedIn}/>}
    {section==="payments"&&<Payments configured={configured} signedIn={signedIn}/>}
    {section==="voice"&&<Voice configured={configured} signedIn={signedIn}/>}
    {section==="settings"&&<>
     <div className="page-heading"><div><h1>Workspace settings</h1><p>Configure the integrations as development progresses.</p></div></div>
     <div className="settings-grid"><div className="panel settings-panel"><span className="module-icon green"><Database size={23}/></span><h2>Storage &amp; authentication</h2><p>{signedIn?"Signed in to Supabase.":"Local browser fixture workspace — no authenticated or shared persistence."}</p><div className="settings-row"><span>Supabase configuration</span><strong>{configured?"Configured":"Not configured"}</strong></div><div className="settings-row"><span>Authenticated session</span><strong>{signedIn?"Active":"None"}</strong></div>{configured&&!signedIn&&<Link href="/login" className="button secondary">Sign in <LogIn size={16}/></Link>}{signedIn&&<button className="button secondary" onClick={logout}>Sign out <LogOut size={16}/></button>}{!signedIn&&<button className="button secondary" onClick={()=>{if(confirm("Clear local Sales, Support, invoice, payment and simulated booking history?")){localStorage.removeItem("nexaflow:voice:fixture:v1");localStorage.removeItem("nexaflow:payments:fixture:v1");localStorage.removeItem("nexaflow:invoices:v1");localStorage.removeItem("nexaflow:support:fixture:v1");save([]);}}}>Clear local fixture history</button>}</div>
     <div className="panel settings-panel"><span className="module-icon purple"><Sparkles size={23}/></span><h2>AI provider</h2><p>{setupError || (live?model?"Local Ollama · "+model:"OpenAI structured drafts. Usage may incur charges.":"Deterministic rules. No model calls.")}</p><Mode live={live} n8n={n8n}/><div className="settings-row"><span>Execution</span><strong>{n8n?"N8N":"DIRECT"}</strong></div></div>
     <div className="panel settings-panel"><span className="module-icon amber"><GitBranch size={23}/></span><h2>Workflow engine</h2><p>Sales and Support run directly or via authenticated n8n callbacks.</p><div className="settings-row"><span>Execution</span><strong>{n8n?"N8N":"DIRECT"}</strong></div><div className="settings-row"><span>n8n workflow</span><strong>{n8n?"Selected":"Off"}</strong></div></div>
     <div className="panel settings-panel"><span className="module-icon cyan"><BookOpen size={23}/></span><h2>Development setup</h2><p>Use the repository README and environment examples. Never enter API keys in this interface, and do not use real customer data in fixture mode.</p><Link href="/" className="text-link">Return to overview <ArrowRight size={15}/></Link></div></div>
    </>}
    {section==="login"&&<div className="login-wrap"><div className="panel form-panel"><div className="panel-heading"><h1>Sign in</h1><p>Use a development account in your configured Supabase project.</p></div>{signedIn?<><p>You are signed in.</p><button className="button secondary" onClick={logout}>Sign out</button><Link href="/" className="text-link">Return to overview</Link></>:configured?<Login/>:<><div className="alert info">Supabase is not configured. Add the project URL and publishable key to web/.env.local and restart the local server.</div><Link href="/" className="button secondary">Continue with local fixtures</Link></>}</div></div>}
    <footer className="footer"><span>NexaFlow AI · Development build 0.1.0</span><span>{live?model?"LIVE · Ollama":"LIVE":"FIXTURE"} · Drafts only</span></footer>
   </div>
  </main>
 </div>;
}
function Stat({title,value,icon,detail}:{title:string;value:string|number;icon:ReactNode;detail:string}){return <div className="stat-card"><div className="stat-top"><span>{title}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><p>{detail}</p></div>;}
function Field({label,value,onChange,placeholder,required,multiline,maxLength=500,readOnly=false}:{label:string;value:string;onChange:(s:string)=>void;placeholder?:string;required?:boolean;multiline?:boolean;maxLength?:number;readOnly?:boolean}){
 return <label className="field"><span>{label}{required&&<span className="required"> *</span>}</span>{multiline?<textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required} maxLength={maxLength} readOnly={readOnly} rows={4}/>:<input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required} maxLength={maxLength} readOnly={readOnly}/>}</label>;
}
function RunTable({runs}:{runs:Run[]}){const SalesIcon=modules[0].icon;return <div className="table-scroll"><table><thead><tr><th>Lead / module</th><th>Status</th><th>Score</th><th>Created</th><th><span className="sr-only">Open</span></th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td><div className="table-lead"><span className="module-icon green mini"><SalesIcon size={16}/></span><div><strong>{r.input.company}</strong><small>Sales AI · {r.ai_mode.toUpperCase()} · {r.workflow_mode.toUpperCase()}</small></div></div></td><td><Status status={r.status}/></td><td className="num">{r.result.score}/100</td><td className="muted">{fmt(r.created_at)}</td><td><Link href={"/sales?run="+r.id} className="text-link">Open <ArrowUpRight size={15}/></Link></td></tr>)}</tbody></table></div>;}
function Result({run,busy,onReview}:{run:Run;busy:boolean;onReview:(r:Review)=>void}){
 const [subject,S]=useState(run.result.email_subject),[email,E]=useState(run.result.email_draft),[linkedin,L]=useState(run.result.linkedin_draft);
 const canReview=run.status==="needs_review";
 const factors=[["Sector fit",run.result.score_breakdown.sector_fit,25],["Supplied evidence",run.result.score_breakdown.evidence,35],["Contact completeness",run.result.score_breakdown.contact,20],["Project fit",run.result.score_breakdown.project_fit,20]] as const;
 return <div className="panel result-panel"><div className="panel-heading between"><div><h2>Qualification result</h2><p>{run.input.company}</p></div><Status status={run.status}/></div><div className="score-section"><div className="score-ring" style={{background:`conic-gradient(var(--green) ${run.result.score}%, #edf2ef 0)`}}><div><strong>{run.result.score}</strong><span>/ 100</span></div></div><div><h3>Opportunity score</h3><p>Deterministic scoring based on your supplied evidence.</p><Mode live={run.ai_mode==="live"} n8n={run.workflow_mode==="n8n"}/></div></div>
 <div className="factors">{factors.map(([name,value,max])=><div key={name}><div className="factor-label"><span>{name}</span><strong>{value}/{max}</strong></div><div className="bar"><div style={{width:(value/max*100)+"%"}}/></div></div>)}</div>
 <div className="result-section">{run.ai_mode==="live"&&<><h3>AI suggestion · verify before use</h3><p>{run.result.summary}</p></>}<h3>Supplied observation</h3><p className="evidence">{run.result.observations[0]?.claim}</p><small className="muted">Not independently verified</small></div>
 <div className="result-section"><h3>Unknowns to verify</h3><ul>{run.result.unknowns.map(x=><li key={x}>{x}</li>)}</ul></div>
 <div className="result-section"><h3>Review outreach drafts</h3><p>Editable until you approve or reject. This is only a local review.</p><Field label="Email subject" value={subject} onChange={S} required maxLength={200} readOnly={!canReview}/><label className="field"><span>Email draft</span><textarea rows={8} value={email} onChange={e=>E(e.target.value)} maxLength={2000} readOnly={!canReview}/></label><label className="field"><span>LinkedIn draft</span><textarea rows={4} value={linkedin} onChange={e=>L(e.target.value)} maxLength={1000} readOnly={!canReview}/></label>{canReview&&<div className="review-actions"><button className="button primary" disabled={busy||!subject.trim()||!email.trim()||!linkedin.trim()} onClick={()=>onReview({decision:"approved",email_subject:subject,email_draft:email,linkedin_draft:linkedin})}><Check size={17}/> Approve draft</button><button className="button secondary" disabled={busy||!subject.trim()||!email.trim()||!linkedin.trim()} onClick={()=>onReview({decision:"rejected",email_subject:subject,email_draft:email,linkedin_draft:linkedin})}><X size={17}/> Reject</button></div>}<p className="form-foot"><ShieldCheck size={14}/> No communication is sent.</p></div></div>;
}
function Login(){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const router=useRouter();
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{const res=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Login failed.");router.push("/");router.refresh();}catch(e){setError(e instanceof Error?e.message:"Login failed.");}finally{setBusy(false);}}
 return <form onSubmit={submit}><label className="field"><span>Email</span><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label><label className="field"><span>Password</span><input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/></label>{error&&<div className="alert error">{error}</div>}<button type="submit" className="button primary full" disabled={busy}>{busy?"Signing in…":"Sign in"}<ArrowRight size={16}/></button></form>;
}
