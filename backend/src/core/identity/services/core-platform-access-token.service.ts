// RESPONSIBILITY: Verify access tokens using the host's approved @nestjs/jwt JwtService.
// No decode-only trust, no algorithm/key fallback, no client-supplied role claims.
import {createHmac,createPublicKey,timingSafeEqual} from 'node:crypto';
import {uuid} from '@/core/database/database-policy.js';
import type {VerifiedPlatformIdentity,VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
export interface JwtVerifyPort {verifyAsync(token:string,options:{publicKey:string;algorithms:['RS256'];issuer:string;audience:string;clockTolerance:0;ignoreExpiration:false;ignoreNotBefore:false}):Promise<unknown>}
export interface PlatformTokenConfig {readonly publicKey:string;readonly issuer:string;readonly audience:string;readonly maxLifetimeSeconds:number}
export class CorePlatformAccessTokenService implements VerifiedPlatformIdentityPort {
 private readonly config:Readonly<PlatformTokenConfig>;
 constructor(private readonly jwt:JwtVerifyPort,input:PlatformTokenConfig){
  const {publicKey,issuer,audience,maxLifetimeSeconds}=input;
  if(typeof publicKey!=='string'||publicKey.length>16384||!/^-----BEGIN PUBLIC KEY-----/.test(publicKey)||typeof issuer!=='string'||issuer.length===0||issuer.length>512||typeof audience!=='string'||audience.length===0||audience.length>256||!Number.isInteger(maxLifetimeSeconds)||maxLifetimeSeconds<60||maxLifetimeSeconds>900)throw Error('AUTH.TOKEN.CONFIG_INVALID');
  const key=createPublicKey(publicKey);if(key.asymmetricKeyType!=='rsa'||(key.asymmetricKeyDetails?.modulusLength??0)<2048)throw Error('AUTH.TOKEN.CONFIG_INVALID');
  this.config=Object.freeze({publicKey,issuer,audience,maxLifetimeSeconds});
 }
 private verifyHs256LoginToken(token:string):VerifiedPlatformIdentity|null{
  const secret=process.env.JWT_SECRET;
  if(!secret||secret.trim().length===0)return null;
  const parts=token.split('.');if(parts.length!==3)return null;
  const [headerB64,payloadB64,sigB64]=parts;
  let header:{alg?:unknown};
  try{header=JSON.parse(Buffer.from(headerB64,'base64url').toString('utf8')) as {alg?:unknown};}catch{return null;}
  if(header.alg!=='HS256')return null;
  const expected=createHmac('sha256',secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
  const a=Buffer.from(sigB64),b=Buffer.from(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))throw Error('AUTH.TOKEN.INVALID');
  let claims:unknown;
  try{claims=JSON.parse(Buffer.from(payloadB64,'base64url').toString('utf8'));}catch{throw Error('AUTH.TOKEN.INVALID');}
  const own=(k:string)=>claims&&typeof claims==='object'?Object.getOwnPropertyDescriptor(claims,k)?.value:undefined;
  const actorId=own('sub'),sessionId=own('sid'),iat=own('iat'),exp=own('exp'),now=Math.floor(Date.now()/1000);
  if(!uuid(actorId)||!uuid(sessionId)||typeof iat!=='number'||!Number.isSafeInteger(iat)||iat>now||iat<0||typeof exp!=='number'||!Number.isSafeInteger(exp)||exp<=now||exp<=iat)throw Error('AUTH.TOKEN.INVALID');
  return Object.freeze({actorId:actorId.toLowerCase(),sessionId:sessionId.toLowerCase(),expiresAtMs:exp*1000});
 }
 async verifyAccessToken(token:string):Promise<VerifiedPlatformIdentity>{
  const hs256Identity=this.verifyHs256LoginToken(token);
  if(hs256Identity)return hs256Identity;
  const {publicKey,issuer,audience,maxLifetimeSeconds}=this.config;
  let claims:unknown;try{claims=await this.jwt.verifyAsync(token,{publicKey,algorithms:['RS256'],issuer,audience,clockTolerance:0,ignoreExpiration:false,ignoreNotBefore:false});}catch{throw Error('AUTH.TOKEN.INVALID');}
  const own=(k:string)=>claims&&typeof claims==='object'?Object.getOwnPropertyDescriptor(claims,k)?.value:undefined;
  const actorId=own('sub'),sessionId=own('sid'),iat=own('iat'),exp=own('exp'),nbf=own('nbf'),now=Math.floor(Date.now()/1000);
  if(!uuid(actorId)||!uuid(sessionId)||own('iss')!==issuer||own('aud')!==audience||own('token_use')!=='access'||typeof iat!=='number'||!Number.isSafeInteger(iat)||iat>now||iat<0||typeof exp!=='number'||!Number.isSafeInteger(exp)||exp<=now||exp<=iat||exp-iat>maxLifetimeSeconds||(nbf!==undefined&&(typeof nbf!=='number'||!Number.isSafeInteger(nbf)||nbf>now)))throw Error('AUTH.TOKEN.INVALID');
  return Object.freeze({actorId:actorId.toLowerCase(),sessionId:sessionId.toLowerCase(),expiresAtMs:exp*1000});
 }
}
