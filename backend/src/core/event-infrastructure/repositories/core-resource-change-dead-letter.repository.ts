// RESPONSIBILITY: Inspect sanitized dead-letter evidence and CAS-requeue only validated committed resource events.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import {readResourceChangeEvidence,resourceChangeColumns} from '@/core/event-infrastructure/domain/core-resource-change-evidence.domain.js';
import type {EventWriteTransaction} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
export interface DeadLetterView {readonly id:string;readonly eventId:string|null;readonly eventType:string|null;readonly attemptCount:number;readonly updatedAt:string;readonly evidence:'VALID'|'QUARANTINED'}
export interface DeadLetterPage {readonly page:number;readonly limit:number;readonly total:number;readonly items:readonly Readonly<DeadLetterView>[]}
export function deadLetterVersion(v:unknown):v is string {
 if(typeof v!=='string'||v.startsWith('0000-')||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(v))return false;
 const millis=v.slice(0,23)+'Z';const date=new Date(millis);return Number.isFinite(date.getTime())&&date.toISOString()===millis;
}
function view(row:Record<string,unknown>):Readonly<DeadLetterView>{
 invariant(uuid(row.id)&&typeof row.attempt_count==='number'&&Number.isInteger(row.attempt_count)&&row.attempt_count>=0&&row.attempt_count<=2147483647&&deadLetterVersion(row.version),'EVENT.DLQ.EVIDENCE_INVALID');
 const evidence=readResourceChangeEvidence(row);
 return Object.freeze({id:row.id,eventId:evidence?.eventId??null,eventType:evidence?.eventType??null,attemptCount:row.attempt_count,updatedAt:row.version,evidence:evidence?'VALID':'QUARANTINED'});
}
export function deadLetterPageInput(page:number,limit:number):void {
 invariant(Number.isSafeInteger(page)&&page>=1&&Number.isSafeInteger(limit)&&limit>=1&&limit<=100&&(page-1)*limit<=10000,'EVENT.DLQ.INPUT_INVALID');
}
const columns=`${resourceChangeColumns},to_char(o.updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS version`;
function active(tx:EventWriteTransaction):void {invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DLQ.TRANSACTION_REQUIRED');}
export class CoreResourceChangeDeadLetterRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'EVENT.DLQ.CONFIG_INVALID');}
 private async verify(tx:EventWriteTransaction,write:boolean):Promise<void>{
  active(tx);const rows=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");active(tx);
  invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.name===this.masterDatabase&&rows[0]?.isolation===(write?'read committed':'repeatable read')&&(!write||rows[0]?.read_only==='off'),'EVENT.DLQ.DATABASE_MISMATCH');
 }
 private async find(tx:EventWriteTransaction,id:string,lock:boolean):Promise<Readonly<DeadLetterView>|null>{
  invariant(uuid(id)&&id===id.toLowerCase(),'EVENT.DLQ.INPUT_INVALID');await this.verify(tx,lock);
  const rows=await tx.query(`SELECT ${columns} FROM public.outbox_events o LEFT JOIN public.events_log e ON e.event_id=o.event_id WHERE o.id=$1::uuid AND o.status='DEAD_LETTER' AND o.published_at IS NULL AND current_database()=$2${lock?' FOR UPDATE OF o':''}`,[id,this.masterDatabase]);active(tx);
  invariant(Array.isArray(rows)&&rows.length<=1,'EVENT.DLQ.EVIDENCE_INVALID');if(rows.length===0)return null;const row=rows[0];
  invariant(row.id===id,'EVENT.DLQ.EVIDENCE_INVALID');return view(row);
 }
 async inspect(tx:EventWriteTransaction,id:string):Promise<Readonly<DeadLetterView>|null>{return this.find(tx,id,false);}
 async list(tx:EventWriteTransaction,page:number,limit:number):Promise<Readonly<DeadLetterPage>>{
  deadLetterPageInput(page,limit);await this.verify(tx,false);
  const counts=await tx.query("SELECT count(*)::text AS total FROM public.outbox_events WHERE status='DEAD_LETTER' AND published_at IS NULL AND current_database()=$1",[this.masterDatabase]);active(tx);
  invariant(Array.isArray(counts)&&counts.length===1&&typeof counts[0]?.total==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(counts[0].total),'EVENT.DLQ.EVIDENCE_INVALID');
  const total=Number(counts[0].total),offset=(page-1)*limit;invariant(Number.isSafeInteger(total),'EVENT.DLQ.EVIDENCE_INVALID');
  const rows=await tx.query(`SELECT ${columns} FROM public.outbox_events o LEFT JOIN public.events_log e ON e.event_id=o.event_id WHERE o.status='DEAD_LETTER' AND o.published_at IS NULL AND current_database()=$1 ORDER BY o.updated_at DESC,o.id DESC LIMIT $2 OFFSET $3`,[this.masterDatabase,limit,offset]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===Math.min(limit,Math.max(0,total-offset)),'EVENT.DLQ.EVIDENCE_INVALID');const items=rows.map(view);
  invariant(new Set(items.map(x=>x.id)).size===items.length,'EVENT.DLQ.EVIDENCE_INVALID');return Object.freeze({page,limit,total,items:Object.freeze(items)});
 }
 async lockForRetry(tx:EventWriteTransaction,id:string,attempts:number,version:string):Promise<Readonly<DeadLetterView>>{
  invariant(Number.isInteger(attempts)&&attempts>=1&&attempts<=2147483647&&deadLetterVersion(version),'EVENT.DLQ.INPUT_INVALID');
  const row=await this.find(tx,id,true);invariant(row&&row.attemptCount===attempts&&row.updatedAt===version,'EVENT.DLQ.STALE');invariant(row.evidence==='VALID'&&row.eventId!==null,'EVENT.DLQ.QUARANTINED');return row;
 }
 async requeue(tx:EventWriteTransaction,row:DeadLetterView):Promise<void>{
  await this.verify(tx,true);invariant(row.evidence==='VALID'&&uuid(row.id)&&uuid(row.eventId)&&deadLetterVersion(row.updatedAt)&&Number.isInteger(row.attemptCount)&&row.attemptCount>=1&&row.attemptCount<=2147483647,'EVENT.DLQ.EVIDENCE_INVALID');
  const changed=await tx.query("WITH changed AS (UPDATE public.outbox_events SET status='PENDING',attempt_count=0,available_at=clock_timestamp(),updated_at=clock_timestamp() WHERE id=$1::uuid AND event_id=$2::uuid AND status='DEAD_LETTER' AND published_at IS NULL AND attempt_count=$3 AND updated_at=$4::timestamptz AND current_database()=$5 RETURNING id) SELECT id::text AS id FROM changed",[row.id,row.eventId,row.attemptCount,row.updatedAt,this.masterDatabase]);active(tx);
  invariant(Array.isArray(changed)&&changed.length===1&&changed[0]?.id===row.id,'EVENT.DLQ.STALE');
 }
}
