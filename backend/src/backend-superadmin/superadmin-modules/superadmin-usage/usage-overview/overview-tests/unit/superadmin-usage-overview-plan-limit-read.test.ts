// RESPONSIBILITY: Verify scoped plan limit reads with mock query and authorization ports.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminUsageOverviewPlanLimitReadRepository as Repository,planLimitKeys,type PlanLimitQuerySource,type PlanLimitReadAuthorization} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-plan-limit-read.repository.js';

const library='11111111-1111-4111-8111-111111111111',actor='22222222-2222-4222-8222-222222222222',subscription='33333333-3333-4333-8333-333333333333',plan='44444444-4444-4444-8444-444444444444';
const row={library_id:library,subscription_id:subscription,plan_id:plan,library_revision:1,subscription_revision:2,plan_revision:3,observed_at:new Date('2026-12-05T00:00:00Z'),branch_limit:'4',admin_limit:'0',staff_limit:null,member_limit:'500',storage_limit_bytes:'9223372036854775807',sms_credits:'10',whatsapp_credits:'5'};
const auth:PlanLimitReadAuthorization={authorize:async()=>({libraryId:library,actorId:actor})};
const setup=async(rows:unknown=[row],a=auth)=>{const calls:{sql:string;parameters?:unknown[]}[]=[];const source:PlanLimitQuerySource={query:async(sql,parameters)=>{calls.push({sql,parameters});return calls.length===1?[{name:'library_master'}]:rows;}};return {repo:await Repository.bind(source,'library_master',a),calls};};
test('scope and exact decimal limits, including null and zero',async()=>{const {repo,calls}=await setup();const v=await repo.read(library);assert.deepEqual(v?.limits,{BRANCH:'4',ADMIN:'0',STAFF:null,MEMBER:'500',STORAGE:'9223372036854775807',SMS:'10',WHATSAPP:'5'});assert.equal(v?.planRevision,3);assert.deepEqual(calls[1].parameters,[library,'library_master']);assert.match(calls[1].sql,/l\.id=\$1::uuid/);assert.match(calls[1].sql,/current_database\(\)=\$2/);assert.match(calls[1].sql,/s\.deleted_at IS NULL/);assert.match(calls[1].sql,/p\.active IS TRUE/);});
test('wrong database fails binding',async()=>await assert.rejects(Repository.bind({query:async()=>[{name:'tenant_db'}]},'library_master',auth),/MASTER_DATABASE_MISMATCH/));
test('invalid or denied scope prevents data query',async()=>{const {repo,calls}=await setup([row],{authorize:async()=>null});await assert.rejects(repo.read('bad'),/SCOPE_INVALID/);await assert.rejects(repo.read(library),/FORBIDDEN/);assert.equal(calls.length,1);});
test('cross-tenant authorization and result rejected',async()=>{const wrong=await setup([row],{authorize:async()=>({libraryId:actor,actorId:actor})});await assert.rejects(wrong.repo.read(library),/FORBIDDEN/);const {repo}=await setup([{...row,library_id:actor}]);await assert.rejects(repo.read(library),/ROW_INVALID/);});
test('no active plan unavailable; duplicates rejected',async()=>{const empty=await setup([]);assert.equal(await empty.repo.read(library),null);const duplicate=await setup([row,row]);await assert.rejects(duplicate.repo.read(library),/AMBIGUOUS/);});
test('invalid quantities, unsafe numbers, revisions and timestamp rejected',async()=>{for(const patch of [{branch_limit:'2147483648'},{storage_limit_bytes:'9223372036854775808'},{member_limit:10},{sms_credits:'-1'},{plan_revision:-1},{observed_at:new Date(NaN)}]){const {repo}=await setup([{...row,...patch}]);await assert.rejects(repo.read(library));}});

test('exported limit keys cannot be mutated to omit an entitlement',async()=>{
  assert.ok(Object.isFrozen(planLimitKeys));
  assert.throws(()=> (planLimitKeys as unknown as string[]).pop(),TypeError);
  const {repo}=await setup();
  assert.equal(Object.keys((await repo.read(library))!.limits).length,7);
});
test('getter and inherited rows are rejected without invoking getters',async()=>{
  let invoked=false;
  const accessor={...row};
  Object.defineProperty(accessor,'plan_id',{get:()=>{invoked=true;return plan;}});
  for(const invalid of [accessor,Object.create(row)]){
    const {repo}=await setup([invalid]);await assert.rejects(repo.read(library),/ROW_INVALID/);
  }
  assert.equal(invoked,false);
});
test('timestamp uses intrinsic value and independent copy',async()=>{
  const observed_at=new Date(row.observed_at);
  observed_at.getTime=()=>{throw Error('spoofed method');};
  const {repo}=await setup([{...row,observed_at}]);
  const result=await repo.read(library);
  observed_at.setUTCFullYear(2099);
  assert.equal(result?.observedAt.toISOString(),row.observed_at.toISOString());
});
test('getter authorization and coercible database names fail closed',async()=>{
  let invoked=false;
  const {repo,calls}=await setup([row],{authorize:async()=>({get libraryId(){invoked=true;return library;},actorId:actor})});
  await assert.rejects(repo.read(library),/FORBIDDEN/);
  assert.equal(invoked,false);assert.equal(calls.length,1);
  await assert.rejects(Repository.bind({query:async()=>{throw Error('unexpected query');}},['library_master'] as unknown as string,auth),/DATABASE_INVALID/);
});
