import test from 'node:test';
import assert from 'node:assert/strict';
import {SuperadminCoreFeatureFlagService} from '../superadmin-core-feature-flag.service.ts';
import {CoreFeatureFlagService} from '../../../core/feature-governance/core-feature-flag.service.ts';
const query={libraryId:'l',featureKey:'export'};
test('role adapter is disabled without bound core',async()=>assert.equal(await new SuperadminCoreFeatureFlagService().isEnabled(query),false));
test('role forwards scope and reevaluates dynamically',async()=>{let calls=0;const core=new CoreFeatureFlagService({evaluate:async q=>{assert.deepEqual(q,query);return ++calls===1;}});const role=new SuperadminCoreFeatureFlagService(core);assert.equal(await role.isEnabled(query),true);assert.equal(await role.isEnabled(query),false);assert.equal(calls,2);});
test('invalid scope and core errors deny',async()=>{let calls=0;const role=new SuperadminCoreFeatureFlagService({isEnabled:async()=>{calls++;throw Error('offline');}});assert.equal(await role.isEnabled({...query,libraryId:''}),false);assert.equal(calls,0);assert.equal(await role.isEnabled(query),false);assert.equal(calls,1);});
