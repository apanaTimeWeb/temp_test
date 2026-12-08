// RESPONSIBILITY: Atomic Redis fixed-window limits on actor and peer IP, centrally configured.
import {createHash} from 'node:crypto';
import {uuid} from '@/core/database/database-policy.js';
import type {RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import type {RequestRateLimit} from '@/core/http/services/core-platform-request.service.js';
export interface RateTier{readonly actorLimit:number;readonly ipLimit:number;readonly windowMs:number}
const script="local a=redis.call('INCR',KEYS[1]); if a==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end; local b=redis.call('INCR',KEYS[2]); if b==1 then redis.call('PEXPIRE',KEYS[2],ARGV[1]) end; if a>tonumber(ARGV[2]) or b>tonumber(ARGV[3]) then return 0 end; return 1";
export class CorePlatformRateLimitService implements RequestRateLimit {
 private readonly tiers:Readonly<Record<'read'|'write',Readonly<RateTier>>>;private readonly prefix:string;
 constructor(private readonly redis:RedisLeaseCommandPort,config:{namespace:string;read:RateTier;write:RateTier}){
  if(!/^[a-z][a-z0-9:_-]{0,63}$/.test(config.namespace))throw Error('RATE_LIMIT.CONFIG.INVALID');
  const check=(v:RateTier)=>{const x={actorLimit:v.actorLimit,ipLimit:v.ipLimit,windowMs:v.windowMs};if(!Number.isSafeInteger(x.actorLimit)||x.actorLimit<1||x.actorLimit>100000||!Number.isSafeInteger(x.ipLimit)||x.ipLimit<1||x.ipLimit>100000||!Number.isSafeInteger(x.windowMs)||x.windowMs<1000||x.windowMs>3600000)throw Error('RATE_LIMIT.CONFIG.INVALID');return Object.freeze(x);};
  this.prefix=config.namespace;this.tiers=Object.freeze({read:check(config.read),write:check(config.write)});
 }
 async consume(tier:'read'|'write',actorId:string,ipAddress:string|null):Promise<void>{
  if(!uuid(actorId)||!['read','write'].includes(tier)||ipAddress===null)throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');
  const c=this.tiers[tier],digest=(s:string)=>createHash('sha256').update(s).digest('hex');
  // Both keys use one Redis cluster hash tag so the script stays atomic across slots.
  const prefix=this.prefix+':{platform-rate-'+tier+'}:';
  let result:unknown;try{result=await this.redis.sendCommand(['EVAL',script,'2',prefix+'actor:'+digest(actorId),prefix+'ip:'+digest(ipAddress),String(c.windowMs),String(c.actorLimit),String(c.ipLimit)]);}catch{throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');}
  if(result===0)throw Error('RATE_LIMIT.REQUEST.EXCEEDED');if(result!==1)throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');
 }
}
