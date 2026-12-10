// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-candidate-policy.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {resolveCandidateFeature,type CandidateFeatureSnapshot,type CandidateOverride} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-candidate-policy.domain.js';

const now=new Date('2026-12-05T00:00:00Z');
const base:CandidateFeatureSnapshot={libraryId:'l',featureId:'f',branchRefId:'b',tenantActive:true,branchVerified:true,featureActive:true,platformDefault:true,tier:'STARTER',starterPlanAllowed:false,professionalPlanAllowed:true,enterprisePlanAllowed:true,overrides:[]};
const grant:CandidateOverride={libraryId:'l',featureId:'f',branchRefId:null,overrideStatus:'Force_Enabled',expiresAt:null,deletedAt:null};
const run=(x:Partial<CandidateFeatureSnapshot>)=>resolveCandidateFeature({...base,...x},now);
test('platform off wins over override',()=>assert.equal(run({platformDefault:false,overrides:[grant]}),false));
test('tier entitlement',()=>{assert.equal(run({}),false);assert.equal(run({tier:'PROFESSIONAL'}),true);});
test('verified tenant grant and branch denial',()=>{assert.equal(run({overrides:[grant]}),true);assert.equal(run({overrides:[grant,{...grant,branchRefId:'b',overrideStatus:'Force_Disabled'}]}),false);});
test('expired branch falls back to tenant',()=>assert.equal(run({overrides:[grant,{...grant,branchRefId:'b',overrideStatus:'Force_Disabled',expiresAt:now}]}),true));
test('retired grant ignored',()=>assert.equal(run({overrides:[{...grant,deletedAt:now}]}),false));
test('invalid scope and duplicate fail closed',()=>{assert.equal(run({overrides:[grant,grant]}),false);assert.equal(run({overrides:[{...grant,libraryId:'other'}]}),false);assert.equal(run({overrides:[{...grant,branchRefId:'other'}]}),false);});
test('unverified branch, inactive tenant or custom plan deny',()=>{for(const x of [{branchVerified:false},{tenantActive:false},{featureActive:false},{tier:'CUSTOM'}]) assert.equal(run({...x,overrides:[grant]}),false);});
test('bad expiration and status deny',()=>{assert.equal(run({overrides:[{...grant,expiresAt:new Date(NaN)}]}),false);assert.equal(run({overrides:[{...grant,overrideStatus:'unknown'}]}),false);});
