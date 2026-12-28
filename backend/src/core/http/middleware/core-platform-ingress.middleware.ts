// RESPONSIBILITY: Reject ambiguous HTTP headers, rate-limit unauthenticated peers before JWT verification, and emit structured security logs.
import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {Logger} from '@nestjs/common';
import {apiFailure} from '@/core/http/services/core-api-error.service.js';
import type {RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {ensureRequestId,extractClientIp,hashClientIp,maskClientIp,sanitizeLogPath,sanitizeUserAgent} from '@/core/observability/logger/core-request-log.utils.js';
export interface IngressRequest {requestId?:string;readonly ip?:string;readonly rawHeaders:readonly string[];readonly socket:{readonly remoteAddress?:string};readonly method?:string;readonly url?:string}
export interface IngressResponse {setHeader(name:string,value:string):void;status(code:number):{json(body:unknown):void}}
const singular=new Set(['authorization','idempotency-key','x-idempotency-key','if-match','content-length','transfer-encoding','content-type','host']);
const lua="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end; if n>tonumber(ARGV[2]) then return 0 end; return 1";
export class CorePlatformIngressMiddleware {
 private draining=false;
 private readonly logger=new Logger('SecurityIngress');
 beginDrain():void{this.draining=true;}
 private readonly config:Readonly<{namespace:string;limit:number;windowMs:number}>;
 constructor(private readonly redis:RedisLeaseCommandPort,config:{namespace:string;limit:number;windowMs:number}){
  const c={...config};if(!/^[a-z][a-z0-9:_-]{0,63}$/.test(c.namespace)||!Number.isSafeInteger(c.limit)||c.limit<1||c.limit>100000||!Number.isSafeInteger(c.windowMs)||c.windowMs<1000||c.windowMs>3600000)throw Error('RATE_LIMIT.CONFIG.INVALID');this.config=Object.freeze(c);
 }
 async check(req:IngressRequest):Promise<void>{
  const raw=req.rawHeaders;if(!Array.isArray(raw)||raw.length%2!==0||raw.length>200)throw Error('VALIDATION.DTO.FAILED');
  const seen=new Set<string>();for(let i=0;i<raw.length;i+=2){const name=raw[i]?.toLowerCase(),value=raw[i+1];if(typeof name!=='string'||typeof value!=='string'||/[\r\n\u0000]/.test(value))throw Error('VALIDATION.DTO.FAILED');if(singular.has(name)){if(seen.has(name))throw Error('VALIDATION.DTO.FAILED');seen.add(name);}}
  if(seen.has('content-length')&&seen.has('transfer-encoding'))throw Error('VALIDATION.DTO.FAILED');
  // Prefer Express req.ip (bounded by TRUST_PROXY hop count) and fall back to socket.remoteAddress.
  const rawIp=(typeof req.ip==='string'&&req.ip.trim().length>0?req.ip.trim():req.socket?.remoteAddress?.trim())??'';
  const ip=rawIp.startsWith('::ffff:')?rawIp.slice(7):rawIp;
  if(!ip||isIP(ip)===0||ip.includes('%'))throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');
  if(req.method==='GET'&&req.url==='/health/live')return;
  if(this.draining)throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');
  const c=this.config,key=c.namespace+':preauth:'+createHash('sha256').update(ip).digest('hex');let result:unknown;
  try{result=await this.redis.sendCommand(['EVAL',lua,'1',key,String(c.windowMs),String(c.limit)]);}catch{throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');}
  if(result===0)throw Error('RATE_LIMIT.REQUEST.EXCEEDED');if(result!==1)throw Error('RATE_LIMIT.BACKEND.UNAVAILABLE');
 }
 async handle(req:IngressRequest,res:IngressResponse,next:()=>void):Promise<void>{
  const requestId=ensureRequestId(req,res);
  try{await this.check(req);}catch(error){
   const body=apiFailure(error,requestId);
   const ip=extractClientIp(req);
   const meta={event:body.statusCode===429?'RATE_LIMIT.EXCEEDED':body.statusCode===400?'INGRESS.HEADER_REJECTED':'INGRESS.DEPENDENCY_UNAVAILABLE',requestId,method:req.method??'GET',path:sanitizeLogPath(req.url),statusCode:body.statusCode,errorCode:body.errorCode,ip:maskClientIp(ip),ipHash:hashClientIp(ip),userAgent:sanitizeUserAgent(req)};
   if(body.statusCode>=500)this.logger.error({message:`${meta.event} ${meta.method} ${meta.path} ${body.statusCode}`,...meta});
   else this.logger.warn({message:`${meta.event} ${meta.method} ${meta.path} ${body.statusCode}`,...meta});
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Request-Id',body.requestId);res.status(body.statusCode).json(body);return;
  }
  next();
 }
}
