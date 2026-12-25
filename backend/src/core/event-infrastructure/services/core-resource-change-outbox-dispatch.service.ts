// RESPONSIBILITY: Drain one committed registered resource-change outbox event into Redis Streams.
// At-least-once: a crash after XADD but before DB commit may redeliver the same event_id.
// No direct side effect in business transactions, no implicit consumers, bounded approximate stream trim (MAXLEN ~ default 10000).
import {databaseName,invariant} from '@/core/database/database-policy.js';
import {CoreResourceChangeDispatchRepository} from '@/core/event-infrastructure/repositories/core-resource-change-dispatch.repository.js';
import type {RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import type {EventWriteTransaction} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
interface Source {readonly isInitialized:boolean;readonly options:{readonly type:string};transaction<T>(isolation:'READ COMMITTED',work:(tx:EventWriteTransaction)=>Promise<T>):Promise<T>}
export const DEFAULT_OUTBOX_STREAM_MAXLEN = 10000;
export interface OutboxDispatchConfig {readonly masterDatabase:string;readonly streamKey:string;readonly maxAttempts:number;readonly retryBaseMs:number;readonly retryMaxMs:number;readonly streamMaxLen?:number}
export type DispatchResult = 'EMPTY'|'PUBLISHED'|'RETRY_SCHEDULED'|'DEAD_LETTER';
export class CoreResourceChangeOutboxDispatchService {
 private readonly config:Readonly<OutboxDispatchConfig & {readonly streamMaxLen:number}>;private readonly repository:CoreResourceChangeDispatchRepository;
 constructor(private readonly source:Source,private readonly redis:RedisLeaseCommandPort,input:OutboxDispatchConfig){
  const c={...input,streamMaxLen:input.streamMaxLen??DEFAULT_OUTBOX_STREAM_MAXLEN};invariant(databaseName(c.masterDatabase)&&/^[a-z][a-z0-9:_-]{0,127}$/.test(c.streamKey)&&Number.isSafeInteger(c.maxAttempts)&&c.maxAttempts>=1&&c.maxAttempts<=20&&Number.isSafeInteger(c.retryBaseMs)&&c.retryBaseMs>=1000&&Number.isSafeInteger(c.retryMaxMs)&&c.retryMaxMs>=c.retryBaseMs&&c.retryMaxMs<=86400000&&Number.isSafeInteger(c.streamMaxLen)&&c.streamMaxLen>=100&&c.streamMaxLen<=10000000,'EVENT.DISPATCH.CONFIG_INVALID');this.config=Object.freeze(c);this.repository=new CoreResourceChangeDispatchRepository(c.masterDatabase);
 }
 async dispatchOne():Promise<DispatchResult>{
  const c=this.config;invariant(this.source.isInitialized&&this.source.options.type==='postgres','EVENT.DISPATCH.DATABASE_MISMATCH');
  return this.source.transaction('READ COMMITTED',async tx=>{
   const active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'EVENT.DISPATCH.TRANSACTION_REQUIRED');active();
   const row=await this.repository.claim(tx);active();if(row===null)return 'EMPTY';
   const attempt=Math.min(row.attemptCount+1,2147483647);
   // Invalid registered rows are quarantined with original payload intact; never publish them or block later valid rows.
   if('poison' in row){await this.repository.complete(tx,row,'DEAD_LETTER',attempt,c.retryBaseMs);active();return 'DEAD_LETTER';}
   let status:DispatchResult='PUBLISHED';
   if(attempt>c.maxAttempts)status='DEAD_LETTER';else{
    // Host Redis client MUST have bounded command timeout and no offline queue. Stable event_id is consumer dedup key.
    try{const reply=await this.redis.sendCommand(['XADD',c.streamKey,'MAXLEN','~',String(c.streamMaxLen),'*','event_id',row.eventId,'event_type',row.eventType,'schema_version','1','aggregate_id',row.aggregateId,'payload',JSON.stringify({aggregateId:row.aggregateId,revision:row.revision,requestId:row.requestId,...(row.libraryId?{libraryId:row.libraryId}:{})})]);invariant(typeof reply==='string'&&/^[0-9]+-[0-9]+$/.test(reply),'EVENT.DISPATCH.REDIS_REPLY_INVALID');}catch{status=attempt>=c.maxAttempts?'DEAD_LETTER':'RETRY_SCHEDULED';}
   }
   active();const delay=Math.min(c.retryMaxMs,c.retryBaseMs*2**Math.min(attempt-1,20));
   await this.repository.complete(tx,row,status==='RETRY_SCHEDULED'?'PENDING':status,attempt,delay);active();return status;
  });
 }
}
