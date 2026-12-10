// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-candidate-provider.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminFeaturesOverviewCandidateProvider,type FeatureSnapshotPort} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-candidate-provider.service.js';

import type {PlanFeatureSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-plan-entitlement.domain.js';

const now=new Date('2026-12-05T00:00:00Z'),query={libraryId:'l',featureKey:'export'};
const snapshot:PlanFeatureSnapshot={libraryId:'l',featureId:'f',branchRefId:null,tenantActive:true,branchVerified:false,featureActive:true,platformDefault:true,tier:'CUSTOM',starterPlanAllowed:false,professionalPlanAllowed:false,enterprisePlanAllowed:false,overrides:[],subscription:{libraryId:'l',planId:'p',status:'ACTIVE',startsAt:new Date('2026-12-01'),expiresAt:null,deletedAt:null},plan:{id:'p',active:true,revision:1,deletedAt:null},featureRevision:1,explicitEntitlements:[{planId:'p',featureId:'f',planRevision:1,featureRevision:1,allowed:true,deletedAt:null}]};
const row={featureKey:'export',observedAt:now,snapshot};
const port:FeatureSnapshotPort={authorize:async()=>true,read:async()=>row};
const provider=(overrides:Partial<FeatureSnapshotPort>={})=>new SuperadminFeaturesOverviewCandidateProvider({...port,...overrides},()=>now,1000);
test('authorized fresh exact entitlement evaluates true',async()=>assert.equal(await provider().evaluate(query),true));
test('authorization denial prevents reads',async()=>{let reads=0;assert.equal(await provider({authorize:async()=>false,read:async()=>{reads++;return row;}}).evaluate(query),false);assert.equal(reads,0);});
test('stale, future, wrong feature, tenant and branch snapshots deny',async()=>{for(const r of [{...row,observedAt:new Date(+now-1001)},{...row,observedAt:new Date(+now+1)},{...row,featureKey:'other'},{...row,snapshot:{...snapshot,libraryId:'other'}},{...row,snapshot:{...snapshot,branchRefId:'other'}}])assert.equal(await provider({read:async()=>r}).evaluate(query),false);});
test('provider failure and missing snapshot fail closed',async()=>{assert.equal(await provider({read:async()=>{throw Error('offline');}}).evaluate(query),false);assert.equal(await provider({read:async()=>null}).evaluate(query),false);});
test('each call reads current flag, no stale cache',async()=>{let count=0;const p=provider({read:async()=>({...row,snapshot:{...snapshot,platformDefault:++count===1}})});assert.equal(await p.evaluate(query),true);assert.equal(await p.evaluate(query),false);});
test('malformed queries fail closed without host access',async()=>{
 let calls=0;const p=provider({authorize:async()=>{calls++;return true;}});
 for(const q of [null,{}, {...query,libraryId:123},{...query,featureKey:' '},{...query,branchRefId:null},{...query,branchRefId:' '}])assert.equal(await p.evaluate(q as unknown as typeof query),false);
 assert.equal(calls,0);
});
test('throwing query getter fails closed',async()=>{
 assert.equal(await provider().evaluate({...query,get libraryId():string{throw Error('invalid');}}),false);
});
test('snapshot read once; checked denial cannot switch to another snapshot',async()=>{
 let reads=0;const returned={...row,get snapshot(){return ++reads===1?{...snapshot,platformDefault:false}:snapshot;}};
 assert.equal(await provider({read:async()=>returned}).evaluate(query),false);assert.equal(reads,1);
});
test('getter cannot substitute feature identity after capture',async()=>{
 let reads=0;const raw={...snapshot,get featureId(){return ++reads===1?'other':'f';}};
 assert.equal(await provider({read:async()=>({...row,snapshot:raw})}).evaluate(query),false);assert.equal(reads,1);
});
test('fake Date object and overridden stale timestamp deny',async()=>{
 const fake={getTime:()=>+now} as unknown as Date;
 assert.equal(await provider({read:async()=>({...row,observedAt:fake})}).evaluate(query),false);
 const stale=new Date(+now-1001);stale.getTime=()=>+now;
 assert.equal(await provider({read:async()=>({...row,observedAt:stale})}).evaluate(query),false);
});
