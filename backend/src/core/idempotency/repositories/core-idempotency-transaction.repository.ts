// RESPONSIBILITY: Shared MASTER_DB retry-safe transaction owner; no feature-specific SQL or response bodies.
import {randomUUID} from 'node:crypto';
import type {DataSource,EntityManager} from 'typeorm';
import {databaseName,invariant,uuid} from '../../database/database-policy.js';
export interface IdempotencyIdentity {
 readonly actorId:string;readonly scopeKey:string;readonly operation:string;readonly key:string;readonly fingerprint:string;
}
export interface IdempotencyResource {readonly id:string;readonly revision:number}
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function resource(value:unknown):IdempotencyResource {
 const x=value as Partial<IdempotencyResource>|null;
 invariant(x&&uuid(x.id)&&Number.isInteger(x.revision)&&Number(x.revision)>=0,'IDEMPOTENCY.RESULT_INVALID');
 return {id:x.id!,revision:x.revision!};
}
export class CoreIdempotencyTransactionRepository {
 private constructor(private readonly source:DataSource,private readonly masterDatabase:string){}
 static async bind(source:DataSource,masterDatabase:string):Promise<CoreIdempotencyTransactionRepository>{
  invariant(source.isInitialized&&source.options.type==='postgres'&&databaseName(masterDatabase),'DATABASE.MASTER.NOT_READY');
  const r=await source.query('SELECT current_database() AS name');
  invariant(Array.isArray(r)&&r.length===1&&r[0].name===masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
  return new CoreIdempotencyTransactionRepository(source,masterDatabase);
 }
 async run(i:IdempotencyIdentity,work:(manager:EntityManager)=>Promise<IdempotencyResource>):Promise<IdempotencyResource>{
  invariant(uuid(i.actorId)&&uuid(i.scopeKey)&&i.scopeKey===i.scopeKey.toLowerCase()&&v4.test(i.key)&&/^[a-z][a-z0-9.-]{0,95}$/.test(i.operation)&&/^[a-f0-9]{64}$/.test(i.fingerprint),'IDEMPOTENCY.INPUT_INVALID');
  const identity=[i.actorId,i.scopeKey,i.operation,i.key];
  return this.source.transaction('READ COMMITTED',async manager=>{
   const db=await manager.query('SELECT current_database() AS name');
   invariant(db[0]?.name===this.masterDatabase,'DATABASE.SOURCE.IDENTITY_MISMATCH');
   const inserted=await manager.query("INSERT INTO public.idempotency_keys(id,actor_id,tenant_scope_key,endpoint_key,idempotency_key,request_fingerprint,status) VALUES ($1,$2,$3,$4,$5,$6,'PENDING') ON CONFLICT (actor_id,tenant_scope_key,endpoint_key,idempotency_key) DO NOTHING RETURNING id",[randomUUID(),...identity,i.fingerprint]);
   const rows=await manager.query('SELECT id,request_fingerprint,status,response_payload FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND endpoint_key=$3 AND idempotency_key=$4 FOR UPDATE',identity);
   invariant(Array.isArray(rows)&&rows.length===1,'IDEMPOTENCY.RECORD_INVALID');
   const row=rows[0];
   invariant(row.request_fingerprint===i.fingerprint,'IDEMPOTENCY.FINGERPRINT_CONFLICT');
   if(inserted.length===0){
    invariant(row.status==='COMPLETED','IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN');
    return resource(row.response_payload);
   }
   invariant(inserted.length===1&&row.id===inserted[0].id&&row.status==='PENDING','IDEMPOTENCY.RECORD_INVALID');
   const result=resource(await work(manager));
   const changed=await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(result),row.id]);
   invariant(Array.isArray(changed)&&changed.length===1,'IDEMPOTENCY.COMPLETION_FAILED');
   return result;
  });
 }
}
