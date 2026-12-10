// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-snapshot-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminFeaturesOverviewSnapshotReadRepository} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-snapshot-read.repository.js';

const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const query={libraryId:id(1),featureKey:'export',branchRefId:id(2)},now=new Date('2026-12-05T00:00:00Z');
const row={library_id:id(1),subscription_id:id(3),subscription_status:'ACTIVE',starts_at:new Date('2026-12-01'),subscription_expires:null,plan_id:id(4),plan_revision:2,tier_type:'CUSTOM',feature_id:id(5),feature_key:'export',feature_revision:3,default_id:id(6),platform_default:true,starter_plan_allowed:false,professional_plan_allowed:false,enterprise_plan_allowed:true,entitlement_id:id(7),allowed:true,entitlement_plan_revision:2,entitlement_feature_revision:3,entitlement_revision:1,entitlement_actor:id(8),override_id:null,observed_at:now};
const override={...row,override_id:id(9),override_library_id:id(1),override_feature_id:id(5),override_branch_id:null,override_status:'Force_Disabled',override_expires:null,override_actor:id(10),override_revision:1};
const auth={actorId:id(11),libraryId:id(1),featureKey:'export',branchRefId:id(2),branchVerified:true};
async function fixture(rows:unknown[],scope:typeof auth|null=auth,evidence=true){
  const calls:{sql:string;params?:unknown[]}[]=[],proofs:string[]=[];
  const source={query:async(sql:string,params?:unknown[])=>{calls.push({sql,params});return params?rows:[{name:'master_db'}];}};
  const repo=await SuperadminFeaturesOverviewSnapshotReadRepository.bind(source,'master_db',{authorize:async()=>scope,verifyEvidence:async(_q,p)=>{proofs.push(p.kind);return evidence;}});
  return {repo,calls,proofs};
}
test('scoped snapshot uses parameterized read and explicit entitlement',async()=>{const f=await fixture([row]);const r=await f.repo.read(query);assert.equal(r?.snapshot.explicitEntitlements[0].allowed,true);assert.equal(r?.snapshot.branchVerified,true);assert.deepEqual(f.calls[1].params,[id(1),'export',id(2),'master_db']);assert.match(f.calls[1].sql,/current_database\(\)=\$4/);assert.match(f.calls[1].sql,/^SELECT/);assert.deepEqual(f.proofs,['ENTITLEMENT']);});
test('tenant and branch override scope and actor evidence',async()=>{const f=await fixture([override,{...override,override_id:id(12),override_branch_id:id(2),override_status:'Force_Enabled'}]);assert.equal((await f.repo.read(query))?.snapshot.overrides.length,2);assert.deepEqual(f.proofs,['OVERRIDE','OVERRIDE','ENTITLEMENT']);});
test('denied scope and unverified branch do not query',async()=>{for(const s of [null,{...auth,libraryId:id(20)},{...auth,branchVerified:false}]){const f=await fixture([row],s);await assert.rejects(f.repo.read(query),/FORBIDDEN/);assert.equal(f.calls.length,1);}});
test('missing snapshot returns null; unverified evidence rejects',async()=>{const f=await fixture([]);assert.equal(await f.repo.read(query),null);const g=await fixture([row],auth,false);await assert.rejects(g.repo.read(query),/EVIDENCE_UNVERIFIED/);});
test('stale revisions, invalid data and mismatched base reject',async()=>{for(const r of [{...row,entitlement_plan_revision:1},{...row,library_id:id(20)},{...row,allowed:'true'},{...row,subscription_expires:now}]){const f=await fixture([r]);await assert.rejects(f.repo.read(query),/INVALID/);}});
test('ambiguous duplicate or cross-branch overrides reject',async()=>{for(const rows of [[override,override],[override,{...override,override_branch_id:id(20)}],[override,{...override,subscription_id:id(20)}],[row,row,row]]){const f=await fixture(rows);await assert.rejects(f.repo.read(query),/AMBIGUOUS|OVERRIDE_INVALID/);}});
test('wrong database cannot bind',async()=>{await assert.rejects(SuperadminFeaturesOverviewSnapshotReadRepository.bind({query:async()=>[{name:'tenant_db'}]},'master_db',{authorize:async()=>auth,verifyEvidence:async()=>true}),/MISMATCH/);});

test('evidence callback cannot change entitlement after validation',async()=>{
  const mutable={...row,starts_at:new Date(row.starts_at),observed_at:new Date(now)};
  const repo=await SuperadminFeaturesOverviewSnapshotReadRepository.bind({query:async(_sql,params)=>params?[mutable]:[{name:'master_db'}]},'master_db',{
    authorize:async()=>auth,
    verifyEvidence:async()=>{mutable.allowed=false;mutable.entitlement_id=id(99);mutable.starts_at.setUTCFullYear(2099);mutable.observed_at.setUTCFullYear(2099);return true;}
  });
  const result=await repo.read(query);
  assert.equal(result?.snapshot.explicitEntitlements[0].allowed,true);
  assert.equal(result?.snapshot.subscription.startsAt.getUTCFullYear(),2026);
  assert.equal(result?.observedAt.getUTCFullYear(),2026);
});
test('override proof cannot mutate the candidate or later evidence row',async()=>{
  const first={...override},second={...override,override_id:id(12),override_branch_id:id(2),override_status:'Force_Enabled'};
  const proofIds:string[]=[];
  const repo=await SuperadminFeaturesOverviewSnapshotReadRepository.bind({query:async(_sql,params)=>params?[first,second]:[{name:'master_db'}]},'master_db',{
    authorize:async()=>auth,
    verifyEvidence:async(_q,proof)=>{proofIds.push(proof.id);first.override_status='Force_Enabled';second.override_id=id(99);return true;}
  });
  const result=await repo.read(query);
  assert.deepEqual(proofIds,[id(9),id(12),id(7)]);
  assert.equal(result?.snapshot.overrides[0].overrideStatus,'Force_Disabled');
});
test('accessor row and inherited required fields fail before evidence',async()=>{
  const accessor={...row};Object.defineProperty(accessor,'allowed',{get:()=>true});
  for(const malformed of [accessor,Object.create(row)]){
    const f=await fixture([malformed]);await assert.rejects(f.repo.read(query),/SNAPSHOT_INVALID/);assert.deepEqual(f.proofs,[]);
  }
});
test('expired override fails closed even if query adapter returned it',async()=>{
  const f=await fixture([{...override,override_expires:new Date(now)}]);
  await assert.rejects(f.repo.read(query),/OVERRIDE_INVALID/);assert.deepEqual(f.proofs,[]);
});
test('non-string feature keys rejected before data query',async()=>{
  const f=await fixture([row]);
  await assert.rejects(f.repo.read({...query,featureKey:['export'] as unknown as string}),/SCOPE_INVALID/);
  assert.equal(f.calls.length,1);
});
