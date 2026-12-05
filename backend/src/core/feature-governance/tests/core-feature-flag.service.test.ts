import test from 'node:test';
import assert from 'node:assert/strict';
import {CoreFeatureFlagService} from '../core-feature-flag.service.ts';
const query={libraryId:'l',featureKey:'feature',branchRefId:'b'};
test('unbound service denies',async()=>assert.equal(await new CoreFeatureFlagService().isEnabled(query),false));
test('provider failure denies',async()=>assert.equal(await new CoreFeatureFlagService({evaluate:async()=>{throw Error('unavailable')}}).isEnabled(query),false));
test('delegates every scoped request without stale caching',async()=>{let n=0;const service=new CoreFeatureFlagService({evaluate:async q=>{assert.deepEqual(q,query);return ++n===1;}});assert.equal(await service.isEnabled(query),true);assert.equal(await service.isEnabled(query),false);});
test('empty scope denies without provider',async()=>{let calls=0;const service=new CoreFeatureFlagService({evaluate:async()=>{calls++;return true;}});assert.equal(await service.isEnabled({...query,libraryId:''}),false);assert.equal(calls,0);});
