// RESPONSIBILITY: Claim one committed resource-change event and persist its dispatch result.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import {isResourceChangeEvent,RESOURCE_CHANGE_EVENT_TYPES,type ResourceChangeEventType} from '@/core/event-registry.constants.js';
import {readResourceChangeEvidence,resourceChangeColumns} from '@/core/event-infrastructure/domain/core-resource-change-evidence.domain.js';
import type {EventWriteTransaction} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
export interface ClaimedResourceChange {readonly id:string;readonly eventId:string;readonly eventType:ResourceChangeEventType;readonly aggregateId:string;readonly revision:number;readonly requestId:string;readonly libraryId?:string;readonly attemptCount:number}
export interface PoisonResourceChange {readonly id:string;readonly attemptCount:number;readonly poison:true}
export class CoreResourceChangeDispatchRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'EVENT.DISPATCH.CONFIG_INVALID');}
 async claim(tx:EventWriteTransaction):Promise<Readonly<ClaimedResourceChange|PoisonResourceChange>|null>{
   const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DISPATCH.TRANSACTION_REQUIRED');active();
   const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");active();invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.masterDatabase&&db[0]?.read_only==='off','EVENT.DISPATCH.DATABASE_MISMATCH');
   const rows=await tx.query(`SELECT ${resourceChangeColumns} FROM public.outbox_events o LEFT JOIN public.events_log e ON e.event_id=o.event_id WHERE o.status='PENDING' AND o.published_at IS NULL AND o.available_at<=CURRENT_TIMESTAMP AND o.event_type=ANY($1::text[]) AND current_database()=$2 ORDER BY o.available_at,o.created_at,o.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED`,[[...RESOURCE_CHANGE_EVENT_TYPES],this.masterDatabase]);active();invariant(Array.isArray(rows)&&rows.length<=1,'EVENT.DISPATCH.ROW_INVALID');if(rows.length===0)return null;
   const row=rows[0];
   invariant(uuid(row.id)&&isResourceChangeEvent(row.event_type)&&Number.isInteger(row.attempt_count)&&row.attempt_count>=0&&row.attempt_count<=2147483647,'EVENT.DISPATCH.ROW_INVALID');
   const evidence=readResourceChangeEvidence(row);
   if(evidence===null||row.attempt_count===2147483647)return Object.freeze({id:row.id,attemptCount:row.attempt_count,poison:true as const});
   return Object.freeze({id:row.id,attemptCount:row.attempt_count,...evidence});
 }
 async complete(tx:EventWriteTransaction,row:Pick<ClaimedResourceChange,'id'|'attemptCount'>,status:'PENDING'|'PUBLISHED'|'DEAD_LETTER',attempt:number,delay:number):Promise<void>{
   const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DISPATCH.TRANSACTION_REQUIRED');active();
   invariant(uuid(row.id)&&Number.isInteger(attempt)&&attempt===Math.min(row.attemptCount+1,2147483647)&&attempt<=2147483647&&Number.isInteger(delay)&&delay>=1000&&delay<=86400000&&(row.attemptCount<2147483647||status==='DEAD_LETTER')&&['PENDING','PUBLISHED','DEAD_LETTER'].includes(status),'EVENT.DISPATCH.RECEIPT_INVALID');
   const changed=await tx.query("WITH changed AS (UPDATE public.outbox_events SET status=$2,attempt_count=$3,published_at=CASE WHEN $2='PUBLISHED' THEN CURRENT_TIMESTAMP ELSE NULL END,available_at=CASE WHEN $2='PENDING' THEN CURRENT_TIMESTAMP+($4::bigint * interval '1 millisecond') ELSE available_at END,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND status='PENDING' AND attempt_count=$5 AND published_at IS NULL RETURNING id) SELECT id::text AS id FROM changed",[row.id,status,attempt,delay,row.attemptCount]);active();invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===row.id,'EVENT.DISPATCH.RECEIPT_INVALID');
 }
}
