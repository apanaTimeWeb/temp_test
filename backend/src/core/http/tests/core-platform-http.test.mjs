// RESPONSIBILITY: Isolated HTTP security and canonical response behavior, not a live Nest/JWT/Redis test.
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID,createHmac} from 'node:crypto';
import {CorePlatformAccessTokenService} from '../../../../dist/core/identity/services/core-platform-access-token.service.js';
import {CorePlatformRequestService,parseBearer} from '../../../../dist/core/http/services/core-platform-request.service.js';
import {CorePlatformRateLimitService} from '../../../../dist/core/http/services/core-platform-rate-limit.service.js';
import {apiFailure} from '../../../../dist/core/http/services/core-api-error.service.js';
import {parseNumberedPage,buildPaginationMeta} from '../../../../dist/core/utils/pagination.utils.js';
const actorId=randomUUID(),sessionId=randomUUID(),requestId=randomUUID(),now=Math.floor(Date.now()/1000);
const claims={sub:actorId,sid:sessionId,iss:'issuer',aud:'platform',token_use:'access',iat:now-1,exp:now+60};
const jwtSecret='test-hs256-secret-key-with-sufficient-length-123456';
const config={jwtSecret,issuer:'issuer',audience:'platform',maxLifetimeSeconds:120};
const signHs256=(header,payload,secret=jwtSecret)=>{const h=Buffer.from(JSON.stringify(header)).toString('base64url');const p=Buffer.from(JSON.stringify(payload)).toString('base64url');const s=createHmac('sha256',secret).update(`${h}.${p}`).digest('base64url');return `${h}.${p}.${s}`;};
const token=signHs256({alg:'HS256',typ:'JWT'},claims);
const unusedJwt={async verifyAsync(){throw Error('UNUSED');}};
test('verified access token port enforces HS256 signature, refresh denial, timestamps, and UUID claims',async()=>{
 const svc=new CorePlatformAccessTokenService(unusedJwt,config);
 assert.deepEqual(await svc.verifyAccessToken(token),{actorId,sessionId,expiresAtMs:claims.exp*1000});
 assert.deepEqual(await svc.verifyAccessToken(signHs256({alg:'HS256',typ:'JWT'},{actorId,sessionId,exp:now+60})),{actorId,sessionId,expiresAtMs:(now+60)*1000});
 for(const bad of [
  signHs256({alg:'HS256',typ:'JWT'},claims,'wrong-secret'),
  signHs256({alg:'RS256',typ:'JWT'},claims),
  signHs256({alg:'none',typ:'JWT'},claims),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,tokenType:'refresh'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,tokenType:'id'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,token_use:'refresh'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,iss:'wrong-issuer'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,aud:'wrong-audience'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,nbf:now+60}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,sub:'not-a-uuid'}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,sid:null}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,exp:now-1}),
  signHs256({alg:'HS256',typ:'JWT'},{...claims,iat:now+5}),
  'malformed-token',
 ])await assert.rejects(svc.verifyAccessToken(bad),/AUTH.TOKEN.INVALID/);
 assert.throws(()=>new CorePlatformAccessTokenService(unusedJwt,{...config,maxLifetimeSeconds:30}),/CONFIG_INVALID/);
 const prev=process.env.JWT_SECRET;
 try{delete process.env.JWT_SECRET;const noSecret=new CorePlatformAccessTokenService(unusedJwt,{...config,jwtSecret:''});await assert.rejects(noSecret.verifyAccessToken(token),/AUTH.TOKEN.INVALID/);}finally{if(prev===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=prev;}
});
test('authentication uses verified actor and trusted peer IP, not caller role or tenant; rejects duplicate header and expired identity',async()=>{const calls=[];const svc=new CorePlatformRequestService({async verifyAccessToken(t){assert.equal(t,token);return {actorId,sessionId,expiresAtMs:Date.now()+10000,role:'arbitrary'};}},{async consume(...args){calls.push(args);}});const ctx=await svc.authenticate('Bearer '+token,'127.0.0.1',requestId,'write');assert.deepEqual(ctx,{actorId,accessToken:token,requestId,ipAddress:'127.0.0.1'});assert.deepEqual(calls,[['write',actorId,'127.0.0.1']]);for(const bad of [undefined,['Bearer '+token],'Bearer '+token+', Bearer '+token,'Bearer '+token+' '])assert.throws(()=>parseBearer(bad),/AUTH.TOKEN.INVALID/);});
test('rate limiter uses one atomic Redis call, scoped hashed keys and configured tiers; rejects unavailable/malformed replies',async()=>{let reply=1;const calls=[];const svc=new CorePlatformRateLimitService({async sendCommand(args){calls.push(args);if(reply==='error')throw Error('secret');return reply;}},{namespace:'test',read:{actorLimit:20,ipLimit:40,windowMs:1000},write:{actorLimit:4,ipLimit:8,windowMs:3000}});await svc.consume('write',actorId,'127.0.0.1');const args=calls[0];assert.equal(args[0],'EVAL');assert.match(args[1],/INCR.*PEXPIRE/);assert.equal(args[2],'2');assert.match(args[3],/\{platform-rate-write\}/);assert.match(args[4],/\{platform-rate-write\}/);assert.ok(!args[3].includes(actorId));assert.ok(!args[4].includes('127.0.0.1'));assert.deepEqual(args.slice(5),['3000','4','8']);reply=0;await assert.rejects(svc.consume('read',actorId,'127.0.0.1'),/EXCEEDED/);for(const r of ['error','1',null]){reply=r;await assert.rejects(svc.consume('read',actorId,'127.0.0.1'),/UNAVAILABLE/);}await assert.rejects(svc.consume('read',actorId,null),/UNAVAILABLE/);});
test('canonical pagination preserves actual count, rejects cursor and unbounded/ambiguous input',()=>{assert.deepEqual(parseNumberedPage({page:'2',limit:'10'}),{page:2,limit:10,offset:10});assert.deepEqual(buildPaginationMeta(21,2,10),{total:21,page:2,limit:10,totalPages:3,hasNextPage:true,hasPrevPage:true});assert.equal(buildPaginationMeta(0,1,10).totalPages,0);for(const x of [{afterId:actorId},{page:'01'},{page:['1']},{limit:'101'},{page:'1e3'},{limit:0},[]])assert.throws(()=>parseNumberedPage(x),/VALIDATION.DTO.FAILED/);});
test('safe errors retain correlation and canonical 409 mismatch, hide unknown database error and distinguish validation from corruption',()=>{for(const [code,status] of [['AUTH.TOKEN.INVALID',401],['AUTH.PLATFORM.FORBIDDEN',403],['PLANS.RESOURCE.NOT_FOUND',404],['IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',409],['PROMOTIONS.TRANSPORT.INVALID',400],['PLANS.SNAPSHOT.INVALID',500],['RATE_LIMIT.REQUEST.EXCEEDED',429],['RATE_LIMIT.BACKEND.UNAVAILABLE',503],['SQL password=secret',500]]){const f=apiFailure(Error(code),requestId);assert.equal(f.statusCode,status);assert.equal(f.requestId,requestId);assert.equal(f.success,false);assert.equal(f.data,null);assert.equal(Object.hasOwn(f,'validationErrors'),status===400);assert.ok(!JSON.stringify(f).includes('secret'));if(code==='IDEMPOTENCY.KEY.PAYLOAD_MISMATCH')assert.equal(f.errorCode,code);}});

test('ioredis binding rejects unsafe offline/retry options and refuses not-ready client',async()=>{
 const {CoreIoredisCommandAdapter}=await import('../../../../dist/core/redis/adapters/core-ioredis-command.adapter.js');
 const calls=[],options={commandTimeout:500,enableOfflineQueue:false,autoResendUnfulfilledCommands:false,maxRetriesPerRequest:0},client={status:'ready',options,async call(...args){calls.push(args);return 'OK';}};
 const adapter=new CoreIoredisCommandAdapter(client);assert.equal(await adapter.sendCommand(['SET','key','value','NX','PX','1000']),'OK');assert.deepEqual(calls[0],['SET','key','value','NX','PX','1000']);
 await assert.rejects(adapter.sendCommand(['FLUSHALL']),/COMMAND.INVALID/);client.status='reconnecting';await assert.rejects(adapter.sendCommand(['SET','key','value']),/COMMAND.UNAVAILABLE/);
 for(const bad of [{enableOfflineQueue:true},{autoResendUnfulfilledCommands:true},{maxRetriesPerRequest:null},{commandTimeout:undefined}])assert.throws(()=>new CoreIoredisCommandAdapter({...client,options:{...options,...bad}}),/CONFIG_INVALID/);
});

test('remaining known input and revision errors are not reported as internal failures',()=>{for(const code of ['PLANS.PAGE.INVALID','PROMOTIONS.PAGE.INVALID','PLANS.WRITE.INPUT_INVALID','PROMOTIONS.WRITE.INPUT_INVALID','PLANS.ACTIVATION.INVALID','PROMOTIONS.ACTIVATION.INVALID'])assert.equal(apiFailure(Error(code),requestId).statusCode,400);for(const code of ['PLANS.REVISION.EXHAUSTED','PROMOTIONS.REVISION.EXHAUSTED','IDEMPOTENCY.FINGERPRINT_CONFLICT'])assert.equal(apiFailure(Error(code),requestId).statusCode,409);assert.equal(apiFailure(Error('IDEMPOTENCY.FINGERPRINT_CONFLICT'),requestId).errorCode,'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');assert.equal(apiFailure(Error('PROMOTIONS.QUOTE.EVIDENCE_INVALID'),requestId).statusCode,500);});
