// RESPONSIBILITY: Runtime factory and query/dependency authorization with real owner source and transport doubles.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {bindSuperadminPlansPricingCatalogRuntime as bind} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-runtime.factory.js';
import {parsePlanWireDraft} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js';
import {SuperadminSubscriptionsOverviewPlanReferenceRepository as ReferenceRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-plan-reference.repository.js';
const database='master_test',actorId=randomUUID(),sessionId=randomUUID(),roleId=randomUUID(),assignmentId=randomUUID(),permissionId=randomUUID(),id=randomUUID();
const request={actorId,accessToken:'fixture-only'};
const config=()=>({masterDatabase:database,command:{scopeKey:randomUUID(),createPermission:'fixture.create',replacePermission:'fixture.replace',currencies:['INR']},query:{listPermission:'fixture.list',detailPermission:'fixture.detail'},platform:{activeUserStatus:'ACTIVE',activeSessionStatus:'ACTIVE',platformRoleScope:'PLATFORM',permissions:['fixture.create','fixture.replace','fixture.list','fixture.detail']},redis:{namespace:'fixture',ttlMs:3000}});
function fixture(){
 const row={id,revision:0,...parsePlanWireDraft({name:'Plan',currency:'INR',monthlyMinor:'9223372036854775807',yearlyMinor:null,halfYearlyMinor:null,branchLimit:null,memberLimit:0,adminLimit:null,staffLimit:null,seatLimit:null,lockerLimit:null,smsCredits:null,whatsappCredits:null,storageLimitBytes:null,apiAccess:null,exportAccess:null,advancedReports:null,freeTrial:null,trialDays:null,backupPolicy:null,supportLevel:null,tierType:null,isPopular:false,active:true}).draft};
 let lease=false,authCalls=0,reads=0,deniedAt=Infinity,bindChecks=0,verifiedCalls=0;
 const permissionCalls=[];
 const source={isInitialized:true,options:{type:'postgres',database},async query(sql){bindChecks++;assert.match(sql,/current_database/);return [{name:database}];},async transaction(isolation,work){
  assert.equal(isolation,'REPEATABLE READ');assert.equal(lease,false,'nested pool lease');lease=true;
  const runner={isTransactionActive:true};let readOnly=false;
  const tx={queryRunner:runner,async query(sql,p){
   assert.equal(runner.isTransactionActive,true);
   if(sql==='SET TRANSACTION READ ONLY'){readOnly=true;return [];}
   assert.equal(readOnly,true);
   if(sql.startsWith('SELECT current_database() AS name'))return [{name:database,read_only:'on'}];
   if(sql.startsWith('SELECT r.id::text AS role_id')){
    assert.deepEqual(p.slice(0,2),[actorId,sessionId]);assert.deepEqual(p.slice(3),['ACTIVE','ACTIVE','PLATFORM',database]);
    assert.doesNotMatch(sql,/FOR SHARE/);permissionCalls.push(p[2]);authCalls++;
    return authCalls>=deniedAt?[]:[{role_id:roleId,assignment_id:assignmentId,permission_id:permissionId}];
   }
   if(sql.startsWith('SELECT current_database() AS database_name'))return [{database_name:database,read_only:'on',isolation:'repeatable read'}];
   if(sql.includes('FROM public.superadmin_saas_plans')){reads++;assert.equal(p[0],database);return p[1]===null||p[1]===id?[row]:[];}
   throw Error('Unexpected SQL: '+sql);
  }};
  try{return await work(tx);}finally{runner.isTransactionActive=false;lease=false;}
 }};
 const identity={async verifyAccessToken(token){verifiedCalls++;assert.equal(token,'fixture-only');return {actorId,sessionId,expiresAtMs:Date.now()+30000};}};
 const redis={async sendCommand(){throw Error('read must not use Redis retry lock');}};
 const reference=new ReferenceRepository(database);
 const start=(cfg=config())=>bind(source,identity,redis,cfg,()=>{},reference);
 return {start,permissionCalls,get authCalls(){return authCalls;},get reads(){return reads;},get bindChecks(){return bindChecks;},get verifiedCalls(){return verifiedCalls;},denyAt(n){deniedAt=n;}};
}
test('runtime factory uses real permission repository on both sides of each read, without nested pool leases',async()=>{
 const f=fixture(),runtime=await f.start(),list=await runtime.queries.list(request,{limit:1}),detail=await runtime.queries.detail(request,id);
 assert.equal(list.items.length,1);assert.equal(list.items[0].id,id);assert.equal(list.nextAfterId,null);assert.deepEqual(detail,list.items[0]);
 assert.deepEqual(f.permissionCalls,['fixture.list','fixture.list','fixture.detail','fixture.detail']);assert.equal(f.verifiedCalls,4);assert.equal(f.reads,2);assert.equal(f.bindChecks,1);
});
test('permission revocation after read discards response; initial denial prevents business SQL',async()=>{
 const f=fixture(),runtime=await f.start();f.denyAt(2);await assert.rejects(runtime.queries.list(request),/AUTH.PLATFORM.FORBIDDEN/);assert.equal(f.reads,1);
 const g=fixture(),r=await g.start();g.denyAt(1);await assert.rejects(r.queries.detail(request,id),/AUTH.PLATFORM.FORBIDDEN/);assert.equal(g.reads,0);
});
test('actor mismatch and permission configuration mismatch fail closed',async()=>{
 const f=fixture(),runtime=await f.start();await assert.rejects(runtime.queries.list({...request,actorId:randomUUID()}),/QUERY.FORBIDDEN/);assert.equal(f.reads,0);
 const g=fixture(),bad=config();bad.platform.permissions=bad.platform.permissions.filter(p=>p!==bad.command.createPermission);
 await assert.rejects(g.start(bad),/PERMISSION_CONFIG_MISMATCH/);assert.equal(g.bindChecks,0);
});
test('dependency reference repository uses authoritative table and refuses malformed evidence or wrong database',async()=>{
 const repository=new ReferenceRepository(database);let referenced=true,mode='off',db=database,resultInvalid=false,queries=0;
 const tx={queryRunner:{isTransactionActive:true},async query(sql,p){
  queries++;if(sql.startsWith('SELECT current_database'))return [{name:db,read_only:mode}];
  assert.equal(sql,'SELECT EXISTS(SELECT 1 FROM public.superadmin_saas_subscriptions WHERE plan_id=$1::uuid) AS referenced');assert.deepEqual(p,[id]);return [{referenced:resultInvalid?'false':referenced}];
 }};
 assert.equal(await repository.hasAnyReference(tx,id),true);referenced=false;assert.equal(await repository.hasAnyReference(tx,id),false);
 resultInvalid=true;await assert.rejects(repository.hasAnyReference(tx,id),/EVIDENCE_INVALID/);
 resultInvalid=false;db='tenant_test';await assert.rejects(repository.hasAnyReference(tx,id),/DATABASE_MISMATCH/);
 db=database;mode='on';await assert.rejects(repository.hasAnyReference(tx,id),/DATABASE_MISMATCH/);
 const before=queries;tx.queryRunner.isTransactionActive=false;await assert.rejects(repository.hasAnyReference(tx,id),/TRANSACTION_REQUIRED/);assert.equal(queries,before);
});
