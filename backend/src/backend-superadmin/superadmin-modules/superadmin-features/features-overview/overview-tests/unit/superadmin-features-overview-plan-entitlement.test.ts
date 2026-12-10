// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-plan-entitlement.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {resolvePlanFeatureCandidate,type PlanFeatureSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-plan-entitlement.domain.js';

const now=new Date('2026-12-05T00:00:00Z');
const base:PlanFeatureSnapshot={libraryId:'l',featureId:'f',branchRefId:null,tenantActive:true,branchVerified:false,featureActive:true,platformDefault:true,tier:'CUSTOM',starterPlanAllowed:false,professionalPlanAllowed:false,enterprisePlanAllowed:false,overrides:[],subscription:{libraryId:'l',planId:'p',status:'ACTIVE',startsAt:new Date('2026-12-01T00:00:00Z'),expiresAt:null,deletedAt:null},plan:{id:'p',active:true,revision:2,deletedAt:null},featureRevision:3,explicitEntitlements:[{planId:'p',featureId:'f',planRevision:2,featureRevision:3,allowed:true,deletedAt:null}]};
const run=(x:Partial<PlanFeatureSnapshot>)=>resolvePlanFeatureCandidate({...base,...x},now);
test('explicit custom plan grants only a matching record',()=>assert.equal(run({}),true));
test('missing or duplicate records deny',()=>{assert.equal(run({explicitEntitlements:[]}),false);assert.equal(run({explicitEntitlements:[...base.explicitEntitlements,...base.explicitEntitlements]}),false);});
test('stale revisions and wrong plan or feature deny',()=>{for(const x of [{planRevision:1},{featureRevision:4},{planId:'other'},{featureId:'other'},{deletedAt:now}])assert.equal(run({explicitEntitlements:[{...base.explicitEntitlements[0],...x}]}),false);});
test('subscription mismatch or inactive/expired/future subscription denies',()=>{for(const x of [{libraryId:'other'},{planId:'other'},{status:'PAST_DUE'},{expiresAt:now},{startsAt:new Date('2027-01-01')},{deletedAt:now}])assert.equal(run({subscription:{...base.subscription,...x}}),false);});
test('global OFF and inactive plan deny despite explicit grant',()=>{assert.equal(run({platformDefault:false}),false);assert.equal(run({plan:{...base.plan,active:false}}),false);});
test('explicit denial remains denied absent an authorized override',()=>assert.equal(run({explicitEntitlements:[{...base.explicitEntitlements[0],allowed:false}]}),false));
