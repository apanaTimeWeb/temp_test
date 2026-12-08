// RESPONSIBILITY: Append registered resource-change metadata to events_log and outbox_events atomically.
// Caller owns the transaction. No direct Redis publication or consumer registration.
import {randomUUID} from 'node:crypto';
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import {assertRegisteredEvent,isResourceChangeEvent,isLibraryScopedResourceEvent,type ResourceChangeEventType} from '@/core/event-registry.constants.js';
export interface EventWriteTransaction {
 readonly queryRunner?: {readonly isTransactionActive:boolean}|null;
 query(sql:string,parameters?:unknown[]):Promise<unknown>;
}
export interface ResourceChangeEvent {
 readonly eventType:ResourceChangeEventType;
 readonly aggregateId:string;
 readonly revision:number;
 readonly requestId:string;
 readonly libraryId:string|null;
}
const err='EVENT.OUTBOX.INVALID';
function own(value:unknown,key:string):unknown {
 const d=value!==null&&typeof value==='object'?Object.getOwnPropertyDescriptor(value,key):undefined;
 invariant(d&&'value' in d,err);return d.value;
}
export class CoreResourceChangeOutboxRepository {
 constructor(private readonly masterDatabase:string){invariant(databaseName(masterDatabase),'EVENT.OUTBOX.DATABASE_INVALID');}
 async append(transaction:EventWriteTransaction,event:ResourceChangeEvent):Promise<string>{
  invariant(transaction.queryRunner?.isTransactionActive===true,'EVENT.OUTBOX.TRANSACTION_REQUIRED');
  invariant(event&&typeof event==='object'&&Reflect.ownKeys(event).length===5,err);
  const eventType=own(event,'eventType'),aggregateId=own(event,'aggregateId'),revision=own(event,'revision'),requestId=own(event,'requestId'),libraryId=own(event,'libraryId');
  invariant(isResourceChangeEvent(eventType)&&uuid(aggregateId)&&uuid(requestId)&&(libraryId===null||uuid(libraryId))&&typeof revision==='number'&&Number.isInteger(revision)&&revision>=0&&revision<=2147483647,err);
  invariant(eventType.endsWith('.CREATED')?revision===0:revision>0,err);
  // Only explicitly registered library-scoped metadata events carry a library UUID.
  invariant(isLibraryScopedResourceEvent(eventType)?uuid(libraryId):libraryId===null,err);
  invariant(!(eventType.startsWith('LIBRARIES.LIBRARY.')||eventType.startsWith('LIBRARIES.PROVISIONING.'))||libraryId===aggregateId,err);
  assertRegisteredEvent(eventType,1);
  const eventId=randomUUID(),logId=randomUUID(),outboxId=randomUUID(),aggregateType=eventType.split('.')[1];
  const payload=JSON.stringify(isLibraryScopedResourceEvent(eventType)?{aggregateId,revision,requestId,libraryId}:{aggregateId,revision,requestId});
  const identity=await transaction.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only");
  invariant(transaction.queryRunner?.isTransactionActive===true,'EVENT.OUTBOX.TRANSACTION_REQUIRED');
  invariant(Array.isArray(identity)&&identity.length===1&&own(identity[0],'name')===this.masterDatabase&&own(identity[0],'read_only')==='off','EVENT.OUTBOX.DATABASE_MISMATCH');
  const rows=await transaction.query("WITH logged AS (INSERT INTO public.events_log(id,event_id,event_type,aggregate_type,aggregate_id,occurred_at,library_id,schema_version,payload) SELECT $1::uuid,$2::uuid,$3::text,$4::text,$5::uuid,CURRENT_TIMESTAMP,$6::uuid,1,$7::jsonb WHERE current_database()=$9 AND current_setting('transaction_read_only',true)='off' RETURNING event_id), queued AS (INSERT INTO public.outbox_events(id,event_id,event_type,aggregate_id,payload,schema_version,available_at,published_at,attempt_count,status) SELECT $8::uuid,event_id,$3::text,$5::uuid,$7::jsonb,1,CURRENT_TIMESTAMP,NULL,0,'PENDING' FROM logged RETURNING event_id) SELECT event_id::text AS event_id FROM queued",[logId,eventId,eventType,aggregateType,aggregateId,libraryId,payload,outboxId,this.masterDatabase]);
  invariant(transaction.queryRunner?.isTransactionActive===true,'EVENT.OUTBOX.TRANSACTION_REQUIRED');
  invariant(Array.isArray(rows)&&rows.length===1&&own(rows[0],'event_id')===eventId,'EVENT.OUTBOX.RECEIPT_INVALID');
  return eventId;
 }
}
