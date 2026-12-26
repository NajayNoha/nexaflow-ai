import "server-only";
import {z} from "zod";

export function localModel(){
  if(process.env.AI_PROVIDER !== "ollama") return "";
  return process.env.OLLAMA_MODEL?.trim() || "qwen3:1.7b";
}

export function providerError(){
  if(localModel()) return /^qwen3:(0\.6|1\.7|4|8)b$/.test(localModel()) ? "" : "Choose an installed local Qwen3 model.";
  if(process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "openai") return "Unknown AI provider.";
  return process.env.OPENAI_API_KEY?.trim() && process.env.OPENAI_CHAT_MODEL?.trim() ? "" : "Check OpenAI credentials and model.";
}

export async function generateLocal<T extends z.ZodType>(schema:T, instructions:string, input:string){
  const model=localModel();
  if(!model || providerError()) throw Error("Check Ollama configuration.");
  if(Buffer.byteLength(input)>3200) throw Error("Local input too long.");
  const response=await fetch("http://127.0.0.1:11434/api/chat",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(29000),
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({
      model,keep_alive:"20m",stream:false,think:false,format:z.toJSONSchema(schema),
      messages:[{role:"system",content:instructions},{role:"user",content:input}],
      options:{temperature:0,num_ctx:4096,num_predict:600}
    })
  });
  if(!response.ok) throw Error("Check Ollama and the installed model.");
  const data=await response.json();
  if(data.done_reason!=="stop") throw Error("Incomplete local output.");
  return schema.parse(JSON.parse(data.message.content));
}
