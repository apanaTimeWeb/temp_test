// RESPONSIBILITY: Derive platform actor exclusively from verified Bearer credentials and trusted socket IP.
import {randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
import {uuid} from '@/core/database/database-policy.js';
import type {VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
export interface PlatformRequest {readonly actorId:string;readonly accessToken:string;readonly requestId:string;readonly ipAddress:string|null}
export interface RequestRateLimit {consume(tier:'read'|'write',actorId:string,ipAddress:string|null):Promise<void>}
export function newRequestId():string{return randomUUID();}
export function parseBearer(value:unknown):string {
 if(typeof value!=='string'||value.length>16391||!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value))throw Error('AUTH.TOKEN.INVALID');return value.slice(7);
}
export class CorePlatformRequestService {
 constructor(private readonly identity:VerifiedPlatformIdentityPort,private readonly limiter:RequestRateLimit){}
 async authenticate(authorization:unknown,peerIp:unknown,requestId:string,tier:'read'|'write'):Promise<PlatformRequest>{
  if(!uuid(requestId))throw Error('AUTH.TOKEN.INVALID');const accessToken=parseBearer(authorization);
  const ipAddress=typeof peerIp==='string'&&isIP(peerIp)!==0&&!peerIp.includes('%')?peerIp:null;
  let verified:unknown;try{verified=await this.identity.verifyAccessToken(accessToken);}catch{throw Error('AUTH.TOKEN.INVALID');}
  const d=(k:string)=>verified&&typeof verified==='object'?Object.getOwnPropertyDescriptor(verified,k)?.value:undefined;
  const actorId=d('actorId'),sessionId=d('sessionId'),expiresAtMs=d('expiresAtMs');
  if(!uuid(actorId)||!uuid(sessionId)||typeof expiresAtMs!=='number'||!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=Date.now())throw Error('AUTH.TOKEN.INVALID');
  await this.limiter.consume(tier,actorId.toLowerCase(),ipAddress);
  return Object.freeze({actorId:actorId.toLowerCase(),accessToken,requestId,ipAddress});
 }
}
