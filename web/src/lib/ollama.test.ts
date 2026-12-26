import {afterEach,expect,it,vi} from "vitest";
import {z} from "zod";
import {generateLocal,providerError} from "./ollama";
import {analyze} from "@/features/support/provider";
import {liveExtract} from "@/features/documents/server";
import {liveProvider} from "@/features/sales/live";
import {example} from "@/features/sales/fixture";
vi.mock("server-only",()=>({}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

function mockLocal(value:unknown,reason="stop"){
  vi.stubEnv("AI_PROVIDER","ollama");
  vi.stubEnv("OLLAMA_MODEL","qwen3:1.7b");
  const request=vi.fn<(url:string,options:RequestInit)=>Promise<Response>>(async ()=>Response.json({
    done_reason:reason,message:{content:JSON.stringify(value)}
  }));
  vi.stubGlobal("fetch",request);
  return request;
}

it("restricts generation to local structured requests without API credentials",async()=>{
  const request=mockLocal({text:"ok"});
  expect(await generateLocal(z.object({text:z.string()}),"rules","data")).toEqual({text:"ok"});
  const [url,opts]=request.mock.calls[0];
  expect(url).toBe("http://127.0.0.1:11434/api/chat");
  expect(opts.redirect).toBe("error");
  expect(opts.headers).toEqual({"Content-Type":"application/json"});
  expect(JSON.parse(String(opts.body))).toMatchObject({model:"qwen3:1.7b",think:false,format:{type:"object"}});
});
it("rejects oversized data and cloud tags before inference",async()=>{
  const request=mockLocal({});
  await expect(generateLocal(z.object({}),"","é".repeat(1601))).rejects.toThrow();
  vi.stubEnv("OLLAMA_MODEL","qwen3:cloud");
  expect(providerError()).toBeTruthy();
  await expect(generateLocal(z.object({}),"","")).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});
it("never falls back on incomplete output or connection failure",async()=>{
  const request=mockLocal({},"length");
  await expect(liveProvider.qualify(example)).rejects.toThrow("Incomplete");
  request.mockRejectedValueOnce(Error("offline"));
  await expect(liveExtract("some invoice")).rejects.toThrow("offline");
  expect(request).toHaveBeenCalledTimes(2);
});
it("rejects invented evidence across all three workflows",async()=>{
  mockLocal({category:"general",priority:"normal",summary:"Test",reasoning:"Test",evidence:"Invented",draft:"Thanks"});
  await expect(analyze({subject:"Delivery",message:"When will the parcel arrive?"})).rejects.toThrow("evidence");
  mockLocal({quote:"Invented quote",opportunity:"Test",email_subject:"Hello",email_draft:"Hi",linkedin_draft:"Hi"});
  await expect(liveProvider.qualify(example)).rejects.toThrow("quote");
  mockLocal({supplier:"Imaginary",number:"",date:"",currency:"",subtotal:"",tax:"",total:""});
  await expect(liveExtract("Supplier: Fictional")).rejects.toThrow("Unsupported");
});
