// RESPONSIBILITY: Shared MASTER_DB retry-safe transaction owner; no feature-specific SQL or response bodies.
import {randomUUID} from 'node:crypto';
import type {DataSource,EntityManager} from 'typeorm';
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import {snapshotMutationResponse,type MutationResponse,type ResponseReplayPolicy} from '@/core/idempotency/domain/core-idempotency-response.domain.js';
import {snapshotIdempotencyIdentity,type IdempotencyIdentity} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
export type {IdempotencyIdentity} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
export interface IdempotencyResource {readonly id:string;readonly revision:number}
export interface IdempotencyReplay<T> {readonly value:T;readonly replayed:boolean;readonly cacheHeader:'IDEMPOTENCY_HIT'|null}
interface Completion<T> {parse(value:unknown):T;stored(value:T):{status:number|null;payload:unknown};replay(row:Record<string,unknown>):T;fullResponse:boolean;authorize?:(manager:EntityManager)=>Promise<boolean>}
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
  return (await this.receipt(i,work)).value;
 }
 /** Internal receipt replay with live authorization on reservation, lock and completion. */
 async runAuthorizedReceipt(i:IdempotencyIdentity,authorize:(manager:EntityManager)=>Promise<boolean>,work:(manager:EntityManager)=>Promise<IdempotencyResource>):Promise<IdempotencyReplay<IdempotencyResource>>{
  invariant(typeof authorize==='function','IDEMPOTENCY.AUTHORIZATION_REQUIRED');
  return this.receipt(i,work,authorize);
 }
 private receipt(i:IdempotencyIdentity,work:(manager:EntityManager)=>Promise<IdempotencyResource>,authorize?:(manager:EntityManager)=>Promise<boolean>):Promise<IdempotencyReplay<IdempotencyResource>>{
  return this.execute(i,work,{fullResponse:false,authorize,parse:resource,stored:value=>({status:null,payload:value}),replay:row=>{
   invariant(row.response_status===null||row.response_status===undefined,'IDEMPOTENCY.REPLAY_FORMAT_MISMATCH');return resource(row.response_payload);
  }});
 }
 /** Store and replay the exact approved successful HTTP response. Legacy receipt records are never silently converted. */
 async runResponse(i:IdempotencyIdentity,policy:ResponseReplayPolicy,work:(manager:EntityManager)=>Promise<MutationResponse>):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  return this.response(i,policy,work);
 }
 /** Required production candidate boundary: authorize before reservation or access to a cached response. */
 async runAuthorizedResponse(i:IdempotencyIdentity,policy:ResponseReplayPolicy,authorize:(manager:EntityManager)=>Promise<boolean>,work:(manager:EntityManager)=>Promise<MutationResponse>):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  invariant(typeof authorize==='function','IDEMPOTENCY.AUTHORIZATION_REQUIRED');
  return this.response(i,policy,work,authorize);
 }
 private async response(i:IdempotencyIdentity,policy:ResponseReplayPolicy,work:(manager:EntityManager)=>Promise<MutationResponse>,authorize?:(manager:EntityManager)=>Promise<boolean>):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  invariant(policy&&typeof policy.approve==='function','IDEMPOTENCY.RESPONSE.NOT_APPROVED');
  const approve=policy.approve.bind(policy);
  const parse=(value:unknown)=>snapshotMutationResponse(value,{approve});
  return this.execute(i,work,{fullResponse:true,authorize,parse,stored:value=>({status:value.statusCode,payload:value.body}),replay:row=>{
   invariant(typeof row.response_status==='number','IDEMPOTENCY.REPLAY_FORMAT_MISMATCH');return parse({statusCode:row.response_status,body:row.response_payload});
  }});
 }
 private async execute<T>(i:IdempotencyIdentity,work:(manager:EntityManager)=>Promise<unknown>,completion:Completion<T>):Promise<IdempotencyReplay<T>>{
  const scope=snapshotIdempotencyIdentity(i);
  invariant(typeof work==='function','IDEMPOTENCY.INPUT_INVALID');
  const params=[scope.actorId,scope.scopeKey,scope.operation,scope.key];
  return this.source.transaction('READ COMMITTED',async manager=>{
   const active=()=>{if(completion.fullResponse||completion.authorize)invariant(manager.queryRunner?.isTransactionActive===true,'IDEMPOTENCY.TRANSACTION_REQUIRED');};
   active();
   invariant(sameDatabase(await manager.query('SELECT current_database() AS name'),this.masterDatabase),'DATABASE.SOURCE.IDENTITY_MISMATCH');
   active();
   if(completion.fullResponse||completion.authorize){const rows=await manager.query("SELECT current_setting('transaction_read_only',true) AS read_only");invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.read_only==='off','IDEMPOTENCY.WRITE_TRANSACTION_REQUIRED');active();}
   const authorize=async():Promise<void>=>{if(completion.authorize){invariant(await completion.authorize(manager)===true,'IDEMPOTENCY.AUTHORIZATION_REQUIRED');active();}};
   await authorize();
   const reservationId=randomUUID();
   const inserted=await manager.query("INSERT INTO public.idempotency_keys(id,actor_id,tenant_scope_key,endpoint_key,idempotency_key,request_fingerprint,status) VALUES ($1,$2,$3,$4,$5,$6,'PENDING') ON CONFLICT (actor_id,tenant_scope_key,endpoint_key,idempotency_key) DO NOTHING RETURNING id",[reservationId,...params,scope.fingerprint]);
   invariant(Array.isArray(inserted)&&(inserted.length===0||(inserted.length===1&&inserted[0]?.id===reservationId)),'IDEMPOTENCY.RECORD_INVALID');
   active();
   const rows=await manager.query('SELECT id,request_fingerprint,status,response_payload,response_status FROM public.idempotency_keys WHERE actor_id=$1 AND tenant_scope_key=$2 AND endpoint_key=$3 AND idempotency_key=$4 FOR UPDATE',params);
   invariant(Array.isArray(rows)&&rows.length===1&&uuid(rows[0]?.id),'IDEMPOTENCY.RECORD_INVALID');
   const row=rows[0];
   // Reservation and row-lock waits can outlive token/session/assignment expiry.
   await authorize();
   invariant(row.request_fingerprint===scope.fingerprint,completion.fullResponse?'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH':'IDEMPOTENCY.FINGERPRINT_CONFLICT');
   active();
   if(inserted.length===0){
    invariant(row.status==='COMPLETED','IDEMPOTENCY.IN_PROGRESS_OR_UNKNOWN');
    return Object.freeze({value:completion.replay(row),replayed:true,cacheHeader:'IDEMPOTENCY_HIT' as const});
   }
   invariant(row.id===reservationId&&row.status==='PENDING'&&row.response_payload===null&&(row.response_status===null||row.response_status===undefined),'IDEMPOTENCY.RECORD_INVALID');
   const result=completion.parse(await work(manager));
   active();
   // Roll back all effects if authorization has expired during the command.
   await authorize();
   const stored=completion.stored(result);
   const changed=completion.fullResponse?await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,response_status=$3,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(stored.payload),reservationId,stored.status]):await manager.query("WITH done AS (UPDATE public.idempotency_keys SET status='COMPLETED',response_payload=$1::jsonb,updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND status='PENDING' RETURNING id) SELECT id FROM done",[JSON.stringify(stored.payload),reservationId]);
   active();
   invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===reservationId,'IDEMPOTENCY.COMPLETION_FAILED');
   return Object.freeze({value:result,replayed:false,cacheHeader:null});
  });
 }
}
