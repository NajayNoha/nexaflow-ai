import "server-only";
import {runSchema, type Run} from "./runs";
export function fromRow(row:Record<string,unknown>):Run{
 return runSchema.parse({id:row.id,module:row.module,status:row.status,ai_mode:row.ai_mode,workflow_mode:row.workflow_mode,data_mode:row.data_mode,input:row.input_json,result:row.result_json,idempotency_key:row.idempotency_key,created_at:row.created_at,finished_at:row.finished_at,storage:"supabase"});
}
export function toRow(run:Run,userId:string){
 return {id:run.id,user_id:userId,module:run.module,status:run.status,ai_mode:run.ai_mode,workflow_mode:run.workflow_mode,data_mode:run.data_mode,input_json:run.input,result_json:run.result,idempotency_key:run.idempotency_key,created_at:run.created_at,finished_at:run.finished_at};
}
