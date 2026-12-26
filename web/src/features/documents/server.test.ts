import {vi,it,expect,afterEach} from "vitest";
import {liveExtract,readBody} from "./server";
import {extract,examples} from "./invoice";
vi.mock("server-only",()=>({}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it("rejects requests beyond the streaming byte limit",async()=>{
 await expect(readBody(new Request("http://localhost",{method:"POST",body:"invoice"}),6)).rejects.toThrow("large");
});
it("validates structured model output against the supplied invoice and fails closed",async()=>{
 vi.stubEnv("OPENAI_API_KEY","mock");
 vi.stubEnv("OPENAI_CHAT_MODEL","mock");
 const text=examples[0][1],raw=extract(text);
 const mock=vi.fn(async()=>Response.json({object:"response",status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(raw)}]}]}));
 vi.stubGlobal("fetch",mock);
 expect(await liveExtract(text)).toEqual(raw);
 raw.total="1999";
 await expect(liveExtract(text)).rejects.toThrow("Unsupported");
 mock.mockResolvedValueOnce(Response.json({object:"response",status:"incomplete",output:[]}));
 await expect(liveExtract(text)).rejects.toThrow();
 expect(mock).toHaveBeenCalledTimes(3);
});
