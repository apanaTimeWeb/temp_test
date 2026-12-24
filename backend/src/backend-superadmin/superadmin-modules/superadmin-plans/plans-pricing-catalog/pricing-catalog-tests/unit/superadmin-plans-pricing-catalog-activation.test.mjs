// RESPONSIBILITY: Exercise actual owner activation, durable replay, audit and outbox using deterministic transport doubles.
// This is not a live PostgreSQL, Redis, JWT or NestJS E2E test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CoreIdempotencyTransactionRepository} from '../../../../../../../dist/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {CoreIdempotencyCommandService} from '../../../../../../../dist/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService} from '../../../../../../../dist/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreResourceChangeOutboxRepository} from '../../../../../../../dist/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import {SuperadminPlansPricingCatalogActivationService as Service} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.js';
import {SuperadminPlansPricingCatalogWriteRepository as Repository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';
import {parsePlanWireDraft,parsePlanIfMatch} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js';
const database='master_test',actorId=randomUUID(),scopeKey=randomUUID(),roleId=randomUUID(),sessionId=randomUUID(),requestId=randomUUID();
const request={actorId,accessToken:'fixture-only',requestId,ipAddress:'127.0.0.1'};
const draft=()=>({name:'Plan',currency:'INR',monthlyMinor:'9223372036854775807',yearlyMinor:null,halfYearlyMinor:null,branchLimit:null,memberLimit:0,adminLimit:null,staffLimit:null,seatLimit:null,lockerLimit:null,smsCredits:null,whatsappCredits:null,storageLimitBytes:null,apiAccess:null,exportAccess:null,advancedReports:null,freeTrial:null,trialDays:null,backupPolicy:null,supportLevel:null,tierType:null,isPopular:false,active:true});
const columns=Object.keys(parsePlanWireDraft(draft()).draft);
async function fixture(){
 let state={rows:new Map(),keys:new Map(),audits:[],events:[]},authCalls=0,denied=false,wrongActor=false,reference=false,outboxFail=false,dependencyCalls=0;
 const redisKeys=new Map(),redis={async sendCommand(args){
  if(args[0]==='SET'){if(redisKeys.has(args[1]))return null;redisKeys.set(args[1],args[2]);return 'OK';}
  if(args[0]==='EVAL'){if(redisKeys.get(args[3])!==args[4])return 0;redisKeys.delete(args[3]);return 1;}
  throw Error('Unexpected Redis command');
 }};
 const source={isInitialized:true,options:{type:'postgres',database},async query(){return [{name:database}];},async transaction(isolation,work){
  assert.equal(isolation,'READ COMMITTED');const next=structuredClone(state),runner={isTransactionActive:true};
  const tx={queryRunner:runner,async query(sql,p){
   assert.equal(runner.isTransactionActive,true);
   if(sql.startsWith('SELECT current_database() AS name'))return [{name:database,read_only:'off'}];
   if(sql.startsWith('SELECT current_database() AS database_name'))return [{database_name:database,read_only:'off'}];
   if(sql.startsWith('SELECT current_setting'))return [{read_only:'off'}];
   if(sql.startsWith('INSERT INTO public.idempotency_keys')){const key=JSON.stringify(p.slice(1,5));if(next.keys.has(key))return [];next.keys.set(key,{id:p[0],request_fingerprint:p[5],status:'PENDING',response_payload:null,response_status:null});return [{id:p[0]}];}
   if(sql.startsWith('SELECT id,request_fingerprint')){const key=JSON.stringify(p);return next.keys.has(key)?[next.keys.get(key)]:[];}
   if(sql.startsWith('WITH done AS')){const row=[...next.keys.values()].find(x=>x.id===p[1]);if(!row)return [];row.status='COMPLETED';row.response_payload=JSON.parse(p[0]);row.response_status=p[2];return [{id:row.id}];}
   if(sql.startsWith('WITH inserted AS (INSERT INTO public.superadmin_saas_plans')){const row={id:p[0],revision:0};columns.forEach((c,i)=>row[c]=p[i+1]);next.rows.set(row.id,row);return [{id:row.id,revision:0}];}
   if(sql.startsWith('SELECT ')&&sql.includes('FROM public.superadmin_saas_plans')&&sql.endsWith('FOR UPDATE')){const row=next.rows.get(p[0]);return row&&row.revision===p[1]?[row]:[];}
   if(sql.startsWith('WITH changed AS (UPDATE public.superadmin_saas_plans')){const row=next.rows.get(p[0]);if(!row||row.revision!==p[1])return [];columns.forEach((c,i)=>row[c]=p[i+2]);row.revision++;return [{id:row.id,revision:row.revision}];}
   if(sql.startsWith('WITH written AS (INSERT INTO public.audit_logs')){next.audits.push(p);return [{id:p[0]}];}
   if(sql.startsWith('WITH logged AS (INSERT INTO public.events_log')){if(outboxFail)throw Error('fixture outbox failure');next.events.push(p);return [{event_id:p[1]}];}
   throw Error('Unexpected SQL: '+sql);
  }};
  try{const result=await work(tx);state=next;return result;}finally{runner.isTransactionActive=false;}
 }};
 const retry=new CoreIdempotencyCommandService(new CoreIdempotencyRedisLeaseService(redis,{namespace:'fixture',ttlMs:3000}),await CoreIdempotencyTransactionRepository.bind(source,database),()=>{});
 const authority={async authorize(tx,token,permission,lock){authCalls++;assert.equal(tx.queryRunner.isTransactionActive,true);assert.equal(token,'fixture-only');assert.equal(lock,true);assert.ok(['fixture.create','fixture.replace'].includes(permission));if(denied)throw Error('fixture forbidden');return {actorId:wrongActor?randomUUID():actorId,sessionId,permissionKey:permission,expiresAtMs:Date.now()+10000,evidence:{roleId}};}};
 const service=new Service(database,new Repository(database),authority,retry,new CoreResourceChangeOutboxRepository(database),{async hasAnyReference(tx,id){assert.equal(tx.queryRunner.isTransactionActive,true);assert.ok(id);dependencyCalls++;return reference;}},{scopeKey,createPermission:'fixture.create',replacePermission:'fixture.replace',currencies:['INR']});
 return {service,get state(){return state;},get authCalls(){return authCalls;},get dependencyCalls(){return dependencyCalls;},deny(){denied=true;},wrongActor(){wrongActor=true;},reference(v){reference=v;},failOutbox(v){outboxFail=v;}};
}
test('strict transport rejects omitted, extra and malformed input and noncanonical If-Match',()=>{
 for(const bad of [{},{...draft(),usageCount:0},{...draft(),monthlyMinor:9007199254740992}])assert.throws(()=>parsePlanWireDraft(bad));
 assert.equal(parsePlanIfMatch('"0"'),0);
 for(const bad of ['0','W/"1"','"01"','"2147483647"','*',1])assert.throws(()=>parsePlanIfMatch(bad));
 
});
test('create replays exact full response, reauthorizes and persists one audit/outbox pair',async()=>{
 const f=await fixture(),key=randomUUID(),first=await f.service.create(request,key,draft()),second=await f.service.create({...request,requestId:randomUUID()},key,draft());
 assert.equal(first.value.statusCode,201);assert.deepEqual(first.value,second.value);assert.equal(second.cacheHeader,'IDEMPOTENCY_HIT');assert.equal(f.authCalls,5);
 assert.equal(f.state.rows.size,1);assert.equal(f.state.audits.length,1);assert.equal(f.state.events.length,1);
 assert.equal(f.state.audits[0][2],'role.'+roleId);assert.equal(f.state.events[0][2],'PLANS.PRICING_PLAN.CREATED');
 assert.deepEqual(JSON.parse(f.state.events[0][6]),{aggregateId:first.value.body.data.id,revision:0,requestId});
 assert.equal(first.value.body.data.monthlyMinor,'9223372036854775807');
 f.deny();await assert.rejects(f.service.create(request,key,draft()),/forbidden/);assert.equal(f.state.audits.length,1);
});
test('actor mismatch and outbox error roll back all writes and retry reservation',async()=>{
 const f=await fixture();f.wrongActor();await assert.rejects(f.service.create(request,randomUUID(),draft()),/AUTHORIZATION_REQUIRED/);assert.equal(f.state.keys.size,0);
 const g=await fixture(),key=randomUUID();g.failOutbox(true);await assert.rejects(g.service.create(request,key,draft()),/fixture outbox failure/);
 assert.equal(g.state.rows.size,0);assert.equal(g.state.keys.size,0);assert.equal(g.state.audits.length,0);
 g.failOutbox(false);await g.service.create(request,key,draft());assert.equal(g.state.events.length,1);
});
test('replace checks revision and allows live quota edits on subscribed plans; retry does not duplicate effects',async()=>{
 const f=await fixture(),first=await f.service.create(request,randomUUID(),draft()),id=first.value.body.data.id,key=randomUUID(),next={...draft(),...{name:'Updated'}};
 const a=await f.service.replace(request,id,'"0"',key,next),b=await f.service.replace(request,id,'"0"',key,next);
 assert.equal(a.value.body.data.revision,1);assert.deepEqual(a.value,b.value);assert.equal(f.state.events.length,2);assert.equal(f.dependencyCalls,0);
 await assert.rejects(f.service.replace(request,id,'"0"',randomUUID(),next),/REVISION.CONFLICT/);
 await assert.rejects(f.service.replace(request,id,'"0"',key,{...next,...{branchLimit:3}}),/KEY.PAYLOAD_MISMATCH/);
 f.reference(true);
 const liveUpdated=await f.service.replace(request,id,'"1"',randomUUID(),{...next,...{branchLimit:3,seatLimit:2,lockerLimit:1}});
 assert.equal(liveUpdated.value.body.data.revision,2);
 assert.equal(liveUpdated.value.body.data.seatLimit,2);
 assert.equal(liveUpdated.value.body.data.lockerLimit,1);
 assert.equal(f.state.rows.get(id).revision,2);
});
test('currency outside authoritative configured set is denied',async()=>{
 const f=await fixture();await assert.rejects(f.service.create(request,randomUUID(),{...draft(),currency:'USD'}),/POLICY_DENIED/);assert.equal(f.state.rows.size,0);assert.equal(f.state.events.length,0);
});
