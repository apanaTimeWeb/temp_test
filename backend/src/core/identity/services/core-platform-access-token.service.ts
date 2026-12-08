// RESPONSIBILITY: Verify access tokens using the host's approved @nestjs/jwt JwtService.
// No decode-only trust, no algorithm/key fallback, no client-supplied role claims.
import {createPublicKey} from 'node:crypto';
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
 async verifyAccessToken(token:string):Promise<VerifiedPlatformIdentity>{
  const {publicKey,issuer,audience,maxLifetimeSeconds}=this.config;
  let claims:unknown;try{claims=await this.jwt.verifyAsync(token,{publicKey,algorithms:['RS256'],issuer,audience,clockTolerance:0,ignoreExpiration:false,ignoreNotBefore:false});}catch{throw Error('AUTH.TOKEN.INVALID');}
  const own=(k:string)=>claims&&typeof claims==='object'?Object.getOwnPropertyDescriptor(claims,k)?.value:undefined;
  const actorId=own('sub'),sessionId=own('sid'),iat=own('iat'),exp=own('exp'),nbf=own('nbf'),now=Math.floor(Date.now()/1000);
  if(!uuid(actorId)||!uuid(sessionId)||own('iss')!==issuer||own('aud')!==audience||own('token_use')!=='access'||typeof iat!=='number'||!Number.isSafeInteger(iat)||iat>now||iat<0||typeof exp!=='number'||!Number.isSafeInteger(exp)||exp<=now||exp<=iat||exp-iat>maxLifetimeSeconds||(nbf!==undefined&&(typeof nbf!=='number'||!Number.isSafeInteger(nbf)||nbf>now)))throw Error('AUTH.TOKEN.INVALID');
  return Object.freeze({actorId:actorId.toLowerCase(),sessionId:sessionId.toLowerCase(),expiresAtMs:exp*1000});
 }
}
