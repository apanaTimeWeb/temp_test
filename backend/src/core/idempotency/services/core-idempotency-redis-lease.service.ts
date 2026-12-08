// RESPONSIBILITY: Distributed retry lease; PostgreSQL remains the durable authority even after lease expiry.
import {createHash,randomUUID} from 'node:crypto';
import {invariant} from '@/core/database/database-policy.js';
import {snapshotIdempotencyScope,type IdempotencyScope} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
// Host adapter must send these commands unchanged to the configured Redis primary; no implicit client dependency.
export interface RedisLeaseCommandPort { sendCommand(command:readonly string[]):Promise<unknown>; }
export interface RetryLease {readonly release:()=>Promise<'RELEASED'|'NOT_OWNER'>;}
const releaseScript="if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end";
export class CoreIdempotencyRedisLeaseService {
 private readonly prefix:string;private readonly ttlMs:number;
 constructor(private readonly redis:RedisLeaseCommandPort,config:{namespace:string;ttlMs:number}){
  const {namespace,ttlMs}=config;invariant(typeof namespace==='string'&&/^[a-z][a-z0-9:_-]{0,63}$/.test(namespace)&&Number.isSafeInteger(ttlMs)&&ttlMs>=1000&&ttlMs<=300000,'IDEMPOTENCY.LEASE.CONFIG_INVALID');
  this.prefix=namespace+':idempotency:';this.ttlMs=ttlMs;
 }
 async acquire(scope:IdempotencyScope):Promise<RetryLease>{
  const x=snapshotIdempotencyScope(scope);
  // Do not include fingerprint: conflicting payloads with the same retry identity share one lock.
  const key=this.prefix+createHash('sha256').update(JSON.stringify([x.actorId,x.scopeKey,x.operation,x.key])).digest('hex');
  const token=randomUUID();let reply:unknown;
  try{reply=await this.redis.sendCommand(['SET',key,token,'NX','PX',String(this.ttlMs)]);}catch{throw Error('IDEMPOTENCY.LEASE.UNAVAILABLE');}
  invariant(reply!==null,'IDEMPOTENCY.LEASE.BUSY');invariant(reply==='OK','IDEMPOTENCY.LEASE.UNAVAILABLE');
  const release=async()=>{
   const result=await this.redis.sendCommand(['EVAL',releaseScript,'1',key,token]);
   invariant(result===0||result===1,'IDEMPOTENCY.LEASE.RELEASE_INVALID');return result===1?'RELEASED' as const:'NOT_OWNER' as const;
  };
  return Object.freeze({release});
 }
}
