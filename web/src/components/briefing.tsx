"use client";
import Link from "next/link";
import {useState} from "react";

const nextStep={
 urgent:["/support","Review escalated tickets first"],
 sales:["/runs","Check sales drafts"],
 support:["/support","Check support replies"],
 clear:["/support","Queue clear · Try a support example"]
};
const guidance={
 shared:"Both modules have failures. Check n8n and the configured AI service before retrying.",
 sales:"Check the sales run limit and input details before retrying.",
 support:"Check the ticket and support workflow before retrying.",
 clear:"No failed workflow jobs."
};
type Brief={priority:keyof typeof nextStep;recovery:keyof typeof guidance;mode:string;
 sales:number;support:number;urgent:number;failedSales:number;failedSupport:number};
export function Briefing(){
 const [data,setData]=useState<Brief>();
 const [state,setState]=useState("idle");
 async function refresh(){
  setState("loading");
  setData(undefined);
  try{
   const res=await fetch("/api/briefing",{method:"POST"});
   if(!res.ok)throw Error();
   setData(await res.json());
   setState("idle");
  }catch{setState("error");}
 }
 return <section className="panel settings-panel">
  <h2>Review brief</h2>
  <p>Check your Sales and Support queues with n8n. Nothing gets sent or retried.</p>
  <button className="button primary" disabled={state==="loading"} onClick={refresh}>
   {state==="loading"?"Checking…":"Check priorities"}</button>
  <div aria-live="polite">
   {state==="error"&&<p>Brief unavailable. Check sign-in and confirm both n8n guides are active.</p>}
   {data&&<>
    <p><strong>{data.mode.toUpperCase()}</strong> · Awaiting review — {data.sales} sales, {data.support} support ({data.urgent} escalated)</p>
    <Link className="text-link" href={nextStep[data.priority][0]}>{nextStep[data.priority][1]} →</Link>
    <p>Failed jobs — {data.failedSales} sales, {data.failedSupport} support. {guidance[data.recovery]}</p>
   </>}
  </div>
 </section>;
}
