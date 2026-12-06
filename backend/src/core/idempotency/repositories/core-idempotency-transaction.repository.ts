// RESPONSIBILITY: Shared MASTER_DB retry-safe transaction owner; no feature-specific SQL or response bodies.
import {randomUUID} from 'node:crypto';
import type {DataSource,EntityManager} from 'typeorm';
import {databaseName,invariant,uuid} from '../../database/database-policy.js';
import {snapshotMutationResponse,type MutationResponse,type ResponseReplayPolicy} from '../domain/core-idempotency-response.domain.js';
export interface IdempotencyIdentity {
 readonly actorId:string;readonly scopeKey:string;readonly operation:string;readonly key:string;readonly fingerprint:string;
}
export interface IdempotencyResource {readonly id:string;readonly revision:number}
export interface IdempotencyReplay<T> {readonly value:T;readonly replayed:boolean;readonly cacheHeader:'IDEMPOTENCY_HIT'|null}
interface Completion<T> {parse(value:unknown):T;stored(value:T):{status:number|null;payload:unknown};replay(row:Record<string,unknown>):T;fullResponse:boolean}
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
  const result=await this.execute(i,work,{fullResponse:false,parse:resource,stored:value=>({status:null,payload:value}),replay:row=>{
   invariant(row.response_status===null||row.response_status===undefined,'IDEMPOTENCY.REPLAY_FORMAT_MISMATCH');return resource(row.response_payload);
  }});
  return result.value;
 }
 /** Store and replay the exact approved successful HTTP response. Legacy receipt records are never silently converted. */
 async runResponse(i:IdempotencyIdentity,policy:ResponseReplayPolicy,work:(manager:EntityManager)=>Promise<MutationResponse>):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  invariant(policy&&typeof policy.approve==='function','IDEMPOTENCY.RESPONSE.NOT_APPROVED');
  const approve=policy.approve.bind(policy);
  const parse=(value:unknown)=>snapshotMutationResponse(value,{approve});
  return this.execute(i,work,{fullResponse:true,parse,stored:value=>({status:value.statusCode,payload:value.body}),replay:row=>{
   invariant(typeof row.response_status==='number','IDEMPOTENCY.REPLAY_FORMAT_MISMATCH');return parse({statusCode:row.response_status,body:row.response_payload});
  }});
 }
 private async execute<T>(i:IdempotencyIdentity,work:(manager:EntityManager)=>Promise<unknown>,completion:Completion<T>):Promise<IdempotencyReplay<T>>{
  const scope=identity(i);
  invariant(typeof work==='function','IDEMPOTENCY.INPUT_INVALID');
  const params=[scope.actorId,scope.scopeKey,scope.operation,scope.key];
  return this.source.transaction('READ COMMITTED',async manager=>{
   const active=()=>{if(completion.fullResponse)invariant(manager.queryRunner?.isTransactionActive===true,'IDEMPOTENCY.TRANSACTION_REQUIRED');};
   active();
   invariant(sameDatabase(await manager.query('SELECT current_database() AS name'),this.masterDatabase),'DATABASE.SOURCE.IDENTITY_MISMATCH');
   active();
   if(completion.fullResponse){const rows=await manager.query("SELECT current_setting('transaction_read_only',true) AS read_only");invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.read_only==='off','IDEMPOTENCY.WRITE_TRANSACTION_REQUIRED');active();}
   const reservationId=randomUUID();
   const inserted=await manager.query("INSERT INTO public.idempotency_keys(id,actor_id,tenant_scope_key,endpoint_key,idempotency_key,request_fingerprint,status) VALUES ($1,$2,$3,$4,$5,$6,'PENDING') ON CONFLICT (actor_id,tenant_scope_key,endpoint_key,idempotency_key) DO NOTHING RETURNING id",[reservationId,...params,scope.fingerprint]);
   invariant(Array.isArray(inserted)&&(inserted.length===0||(inserted.length===1&&inserted[0]?.id===reservationId)),'IDEMPOTENCY.RECORD_INVALID');
   active();
   const rows=await manager.query('SELECT id,request_fingerprint,status,response_payload,response_status FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND endpoint_key=$3 AND idempotency_key=$4 FOR UPDATE',params);
   invariant(Array.isArray(rows)&&rows.length===1&&uuid(rows[0]?.id),'IDEMPOTENCY.RECORD_INVALID');
   const row=rows[0];
   invariant(row.request_fingerprint===scope.fingerprint,completion.fullResponse?'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH':'IDEMPOTENCY.FINGERPRINT_CONFLICT');
   active();
   if(inserted.length===0){
    invariant(row.status==='COMPLETED','IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN');
    return Object.freeze({value:completion.replay(row),replayed:true,cacheHeader:'IDEMPOTENCY_HIT' as const});
   }
   invariant(row.id===reservationId&&row.status==='PENDING'&&row.response_payload===null&&(row.response_status===null||row.response_status===undefined),'IDEMPOTENCY.RECORD_INVALID');
   const result=completion.parse(await work(manager));
   active();
   const stored=completion.stored(result);
   const changed=completion.fullResponse?await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,response_status=$3,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(stored.payload),reservationId,stored.status]):await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(stored.payload),reservationId]);
   active();
   invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===reservationId,'IDEMPOTENCY.COMPLETION_FAILED');
   return Object.freeze({value:result,replayed:false,cacheHeader:null});
  });
 }
}
