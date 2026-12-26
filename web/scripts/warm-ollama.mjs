import {parseEnv} from "node:util";
import {readFileSync} from "node:fs";

const config=parseEnv(readFileSync(new URL("../.env.local",import.meta.url),"utf8"));
const model=config.OLLAMA_MODEL?.trim() || "qwen3:1.7b";
if(!/^qwen3:(0\.6|1\.7|4|8)b$/.test(model)) throw Error("Select a local Qwen3 model.");
const response=await fetch("http://127.0.0.1:11434/api/chat",{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(150000),
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({model,stream:false,think:false,keep_alive:"20m",
    messages:[{role:"user",content:"Say OK."}],options:{num_ctx:4096,num_predict:8}})
});
if(!response.ok || !(await response.json()).message?.content) throw Error("Check Ollama and the installed model.");
console.log("Local model ready",model);
