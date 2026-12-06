// RESPONSIBILITY: Claim one committed resource-change event and persist its dispatch result.
import {databaseName,invariant,uuid} from '../../database/database-policy.ts';
import {isResourceChangeEvent,RESOURCE_CHANGE_EVENT_TYPES,type ResourceChangeEventType} from '../../event-registry.constants.ts';
import type {EventWriteTransaction} from './core-resource-change-outbox.repository.ts';
export interface ClaimedResourceChange {readonly id:string;readonly eventId:string;readonly eventType:ResourceChangeEventType;readonly aggregateId:string;readonly revision:number;readonly requestId:string;readonly attemptCount:number}
export interface PoisonResourceChange {readonly id:string;readonly attemptCount:number;readonly poison:true}
export class CoreResourceChangeDispatchRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'EVENT.DISPATCH.CONFIG_INVALID');}
 async claim(tx:EventWriteTransaction):Promise<Readonly<ClaimedResourceChange|PoisonResourceChange>|null>{
   const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DISPATCH.TRANSACTION_REQUIRED');active();
   const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");active();invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.masterDatabase&&db[0]?.read_only==='off','EVENT.DISPATCH.DATABASE_MISMATCH');
   const rows=await tx.query("SELECT o.id::text AS id,o.event_id::text AS event_id,o.event_type,o.aggregate_id::text AS aggregate_id,o.schema_version,o.payload,o.attempt_count,e.payload AS log_payload,e.event_type AS log_type,e.aggregate_id::text AS log_aggregate,e.schema_version AS log_version,e.library_id FROM public.outbox_events o LEFT JOIN public.events_log e ON e.event_id=o.event_id WHERE o.status='PENDING' AND o.published_at IS NULL AND o.available_at<=CURRENT_TIMESTAMP AND o.event_type=ANY($1::text[]) AND current_database()=$2 ORDER BY o.available_at,o.created_at,o.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED",[[...RESOURCE_CHANGE_EVENT_TYPES],this.masterDatabase]);active();invariant(Array.isArray(rows)&&rows.length<=1,'EVENT.DISPATCH.ROW_INVALID');if(rows.length===0)return null;
   const row=rows[0],p=row?.payload,log=row?.log_payload;
   const validPayload=(value:unknown)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Reflect.ownKeys(value).length!==3)return false;const x=value as Record<string,unknown>;return uuid(x.aggregateId)&&uuid(x.requestId)&&typeof x.revision==='number'&&Number.isSafeInteger(x.revision)&&x.revision>=0&&x.revision<=2147483647;};
   invariant(uuid(row.id)&&isResourceChangeEvent(row.event_type)&&Number.isInteger(row.attempt_count)&&row.attempt_count>=0&&row.attempt_count<2147483647,'EVENT.DISPATCH.ROW_INVALID');
   if(!(uuid(row.event_id)&&uuid(row.aggregate_id)&&row.schema_version===1&&row.log_type===row.event_type&&row.log_aggregate===row.aggregate_id&&row.log_version===1&&row.library_id===null&&validPayload(p)&&validPayload(log)&&p.aggregateId===row.aggregate_id&&p.aggregateId===log.aggregateId&&p.revision===log.revision&&p.requestId===log.requestId&&(row.event_type.endsWith('.CREATED')?p.revision===0:p.revision>0)))return Object.freeze({id:row.id,attemptCount:row.attempt_count,poison:true as const});
   return Object.freeze({id:row.id,eventId:row.event_id,eventType:row.event_type,aggregateId:row.aggregate_id,revision:p.revision,requestId:p.requestId,attemptCount:row.attempt_count});
 }
 async complete(tx:EventWriteTransaction,row:Pick<ClaimedResourceChange,'id'|'attemptCount'>,status:'PENDING'|'PUBLISHED'|'DEAD_LETTER',attempt:number,delay:number):Promise<void>{
   const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DISPATCH.TRANSACTION_REQUIRED');active();
   invariant(uuid(row.id)&&Number.isInteger(attempt)&&attempt===row.attemptCount+1&&attempt<=2147483647&&Number.isInteger(delay)&&delay>=1000&&delay<=86400000&&['PENDING','PUBLISHED','DEAD_LETTER'].includes(status),'EVENT.DISPATCH.RECEIPT_INVALID');
   const changed=await tx.query("WITH changed AS (UPDATE public.outbox_events SET status=$2,attempt_count=$3,published_at=CASE WHEN $2='PUBLISHED' THEN CURRENT_TIMESTAMP ELSE NULL END,available_at=CASE WHEN $2='PENDING' THEN CURRENT_TIMESTAMP+($4::bigint * interval '1 millisecond') ELSE available_at END,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND status='PENDING' AND attempt_count=$5 AND published_at IS NULL RETURNING id) SELECT id::text AS id FROM changed",[row.id,status,attempt,delay,row.attemptCount]);active();invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===row.id,'EVENT.DISPATCH.RECEIPT_INVALID');
 }
}
