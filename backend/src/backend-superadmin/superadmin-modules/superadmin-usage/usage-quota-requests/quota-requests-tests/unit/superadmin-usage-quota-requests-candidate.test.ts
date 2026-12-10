// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-candidate.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {quotaQuantity, validateQuotaCandidate} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-candidate.domain.js';

const valid = {resourceType:'BRANCH',currentUsage:'15',currentLimit:'10',requestedLimit:'20',unit:'branches',businessJustification:'Expansion'};
test('exact bigint boundaries',()=>{assert.equal(quotaQuantity('9223372036854775807'),9223372036854775807n); for(const v of ['9223372036854775808','-1','1.5','01','1e3',' 1',1, null]) assert.throws(()=>quotaQuantity(v));});
test('accept over-limit snapshot without changing quota',()=>assert.doesNotThrow(()=>validateQuotaCandidate(valid)));
test('reject non-expansion',()=>{for(const requestedLimit of ['0','9','10']) assert.throws(()=>validateQuotaCandidate({...valid,requestedLimit}));});
test('reject unknown resource and blank justification',()=>{assert.throws(()=>validateQuotaCandidate({...valid,resourceType:'BACKUP'}));assert.throws(()=>validateQuotaCandidate({...valid,businessJustification:'  '}));});
