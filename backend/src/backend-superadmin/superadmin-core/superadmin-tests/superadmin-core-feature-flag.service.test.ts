// RESPONSIBILITY: Superadmin module artifact for superadmin-core-feature-flag.service.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminCoreFeatureFlagService} from '@/backend-superadmin/superadmin-core/superadmin-services/superadmin-core-feature-flag.service.js';
import {CoreFeatureFlagService,type FeatureFlagQuery} from '@/core/feature-governance/core-feature-flag.service.js';

const query={libraryId:'11111111-1111-4111-8111-111111111111',featureKey:'export'};
test('role adapter is disabled without bound core',async()=>assert.equal(await new SuperadminCoreFeatureFlagService().isEnabled(query),false));
test('role forwards scope and reevaluates dynamically',async()=>{let calls=0;const core=new CoreFeatureFlagService({evaluate:async q=>{assert.deepEqual(q,query);return ++calls===1;}});const role=new SuperadminCoreFeatureFlagService(core);assert.equal(await role.isEnabled(query),true);assert.equal(await role.isEnabled(query),false);assert.equal(calls,2);});
test('invalid scope and core errors deny',async()=>{let calls=0;const role=new SuperadminCoreFeatureFlagService({isEnabled:async()=>{calls++;throw Error('offline');}});for(const input of [null,undefined,{...query,libraryId:''},{...query,branchRefId:null}])assert.equal(await role.isEnabled(input as FeatureFlagQuery),false);assert.equal(calls,0);assert.equal(await role.isEnabled(query),false);assert.equal(calls,1);});
test('role forwards only immutable approved scope and requires literal true',async()=>{const role=new SuperadminCoreFeatureFlagService({isEnabled:async q=>{assert.ok(Object.isFrozen(q));assert.deepEqual(q,query);return 'yes' as unknown as boolean;}});const input={...query,isAdmin:true};assert.equal(await role.isEnabled(input),false);});
