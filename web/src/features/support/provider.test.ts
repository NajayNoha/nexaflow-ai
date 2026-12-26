import {afterEach,it,expect,vi} from "vitest";
import {analyze} from "./provider";
import {examples} from "./triage";

vi.mock("server-only",()=>({}));
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it("validates OpenAI structured replies and forces escalation despite model priority",async()=>{
 vi.stubEnv("OPENAI_API_KEY","mock");
 vi.stubEnv("OPENAI_CHAT_MODEL","mock");
 const output={category:"general",priority:"low",summary:"Ticket",reasoning:"Routine",draft:"Thank you for reporting.",evidence:"Checkout is down"};
 const mock=vi.fn(async()=>Response.json({object:"response",status:"completed",
   output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(output)}]}]}));
 vi.stubGlobal("fetch",mock);
 expect(await analyze(examples[1])).toMatchObject({category:"technical",priority:"urgent"});
 mock.mockResolvedValueOnce(Response.json({object:"response",status:"incomplete",output:[]}));
 await expect(analyze(examples[0])).rejects.toThrow();
 expect(mock).toHaveBeenCalledTimes(2);
});
