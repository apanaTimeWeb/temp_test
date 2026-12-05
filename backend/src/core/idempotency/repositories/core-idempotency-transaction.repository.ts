// RESPONSIBILITY: Shared MASTER_DB retry-safe transaction owner; no feature-specific SQL or response bodies.
import {randomUUID} from 'node:crypto';
import type {DataSource,EntityManager} from 'typeorm';
import {databaseName,invariant,uuid} from '../../database/database-policy.js';
export interface IdempotencyIdentity {
 readonly actorId:string;readonly scopeKey:string;readonly operation:string;readonly key:string;readonly fingerprint:string;
}
export interface IdempotencyResource {readonly id:string;readonly revision:number}
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** Snapshot only scalar contract fields before any asynchronous work; no caller-controlled coercion. */
function identity(value:unknown):Readonly<IdempotencyIdentity> {
 invariant(value&&typeof value==='object','IDEMPOTENCY.INPUT_INVALID');
 const x=value as Partial<IdempotencyIdentity>;
 const {actorId,scopeKey,operation,key,fingerprint}=x;
 invariant(uuid(actorId)&&uuid(scopeKey)&&scopeKey===scopeKey.toLowerCase()&&typeof key==='string'&&v4.test(key)&&typeof operation==='string'&&/^[a-z][a-z0-9.-]{0,95}$/.test(operation)&&typeof fingerprint==='string'&&/^[a-f0-9]{64}$/.test(fingerprint),'IDEMPOTENCY.INPUT_INVALID');
 return Object.freeze({actorId:actorId.toLowerCase(),scopeKey,operation,key:key.toLowerCase(),fingerprint});
}
/** Only the resource identity and persisted int32 revision may be replayed; never store arbitrary response data. */
function resource(value:unknown):IdempotencyResource {
 invariant(value&&typeof value==='object','IDEMPOTENCY.RESULT_INVALID');
 const {id,revision}=value as Partial<IdempotencyResource>;
 invariant(uuid(id)&&typeof revision==='number'&&Number.isInteger(revision)&&revision>=0&&revision<=2147483647,'IDEMPOTENCY.RESULT_INVALID');
 return Object.freeze({id:id.toLowerCase(),revision});
}
function sameDatabase(rows:unknown,name:string):boolean {
 return Array.isArray(rows)&&rows.length===1&&rows[0]?.name===name;
}
/**
 * Run a trusted owner command with one durable reservation and completion in the same transaction.
 * Denies invalid identity, wrong database, conflicting fingerprint and corrupt replay/RETURNING rows.
 * The caller owns authentication, authorization and canonical request hashing; no public route or external side effect here.
 */
export class CoreIdempotencyTransactionRepository {
 private constructor(private readonly source:DataSource,private readonly masterDatabase:string){}
 static async bind(source:DataSource,masterDatabase:string):Promise<CoreIdempotencyTransactionRepository>{
  invariant(source.isInitialized&&source.options.type==='postgres'&&databaseName(masterDatabase),'DATABASE.MASTER.NOT_READY');
  invariant(sameDatabase(await source.query('SELECT current_database() AS name'),masterDatabase),'DATABASE.SOURCE.IDENTITY_MISMATCH');
  return new CoreIdempotencyTransactionRepository(source,masterDatabase);
 }
 async run(i:IdempotencyIdentity,work:(manager:EntityManager)=>Promise<IdempotencyResource>):Promise<IdempotencyResource>{
  const scope=identity(i);
  invariant(typeof work==='function','IDEMPOTENCY.INPUT_INVALID');
  const params=[scope.actorId,scope.scopeKey,scope.operation,scope.key];
  return this.source.transaction('READ COMMITTED',async manager=>{
   invariant(sameDatabase(await manager.query('SELECT current_database() AS name'),this.masterDatabase),'DATABASE.SOURCE.IDENTITY_MISMATCH');
   const reservationId=randomUUID();
   const inserted=await manager.query("INSERT INTO public.idempotency_keys(id,actor_id,tenant_scope_key,endpoint_key,idempotency_key,request_fingerprint,status) VALUES ($1,$2,$3,$4,$5,$6,'PENDING') ON CONFLICT (actor_id,tenant_scope_key,endpoint_key,idempotency_key) DO NOTHING RETURNING id",[reservationId,...params,scope.fingerprint]);
   invariant(Array.isArray(inserted)&&(inserted.length===0||(inserted.length===1&&inserted[0]?.id===reservationId)),'IDEMPOTENCY.RECORD_INVALID');
   const rows=await manager.query('SELECT id,request_fingerprint,status,response_payload FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND endpoint_key=$3 AND idempotency_key=$4 FOR UPDATE',params);
   invariant(Array.isArray(rows)&&rows.length===1&&uuid(rows[0]?.id),'IDEMPOTENCY.RECORD_INVALID');
   const row=rows[0];
   invariant(row.request_fingerprint===scope.fingerprint,'IDEMPOTENCY.FINGERPRINT_CONFLICT');
   if(inserted.length===0){
    invariant(row.status==='COMPLETED','IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN');
    return resource(row.response_payload);
   }
   invariant(row.id===reservationId&&row.status==='PENDING'&&row.response_payload===null,'IDEMPOTENCY.RECORD_INVALID');
   const result=resource(await work(manager));
   const changed=await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(result),reservationId]);
   invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===reservationId,'IDEMPOTENCY.COMPLETION_FAILED');
   return result;
  });
 }
}
