import "server-only";
import {execFile} from "node:child_process";
import {join} from "node:path";
import {z} from "zod";

let active=0;
export async function embed(texts:string[]){
 if(!texts.length||texts.length>60||active>=2)throw Error("Embedding capacity reached. Try again shortly.");
 active++;
 try{
  const raw=await new Promise<string>((resolve,reject)=>{
   const proc=execFile(/* turbopackIgnore: true */ process.env.KNOWLEDGE_PYTHON||process.env.PDF_PYTHON||"python",
    ["-I",join(process.cwd(),"scripts","embed.py")],{timeout:30000,windowsHide:true,maxBuffer:512000,encoding:"utf8"},
    (err,out)=>err?reject(Error(err.code===3?"A passage exceeds 256 tokens. Split or shorten the input.":"Local embeddings unavailable. Check Python and the MiniLM installation.")):resolve(out));
   proc.stdin?.on("error",()=>{}).end(JSON.stringify(texts));
  });
  return z.array(z.array(z.number().finite()).length(384)).length(texts.length).parse(raw.trim().split(/\r?\n/).map(s=>JSON.parse(s)));
 }finally{active--;}
}
