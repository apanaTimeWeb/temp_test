// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-review-preview.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {previewQuotaReview,type PendingQuotaSnapshot,type AuthoritativeQuotaSnapshot,type ReviewProposal} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.js';

const request:PendingQuotaSnapshot={id:'r',libraryId:'l',resourceType:'BRANCH',unit:'branches',requestedLimit:'20',currentLimit:'10',status:'PENDING',revision:1,submittedById:'u'};
const quota:AuthoritativeQuotaSnapshot={libraryId:'l',resourceType:'BRANCH',unit:'branches',currentLimit:'10',currentUsage:'12',revision:'q1'};
const approve:ReviewProposal={decision:'APPROVE',expectedRevision:1,approvedLimit:'15'};
test('preview exact approved limit without side effects or fee',()=>{const r=previewQuotaReview(request,quota,'reviewer',approve);assert.deepEqual(r,{requestId:'r',libraryId:'l',requestRevision:1,quotaRevision:'q1',reviewerId:'reviewer',decision:'APPROVE',approvedLimit:'15',notes:null});assert.equal(request.status,'PENDING');});
test('stale revision and nonpending request denied',()=>{assert.throws(()=>previewQuotaReview(request,quota,'reviewer',{...approve,expectedRevision:0}));assert.throws(()=>previewQuotaReview({...request,status:'APPROVED'},quota,'reviewer',approve));});
test('scope and unit mismatch or changed limit denied',()=>{for(const x of [{libraryId:'other'},{resourceType:'SMS'},{unit:'bytes'},{currentLimit:'11'},{revision:''}])assert.throws(()=>previewQuotaReview(request,{...quota,...x},'reviewer',approve));});
test('self-review and invalid actor denied',()=>{for(const a of ['u',''])assert.throws(()=>previewQuotaReview(request,quota,a,approve));});
test('invalid approved limit denied',()=>{for(const approvedLimit of ['10','11','21','1.5','9223372036854775808'])assert.throws(()=>previewQuotaReview(request,quota,'reviewer',{...approve,approvedLimit}));});
test('reject requires reason and emits no entitlement or billing mutation',()=>{assert.throws(()=>previewQuotaReview(request,quota,'reviewer',{decision:'REJECT',expectedRevision:1,reason:' '}));assert.deepEqual(previewQuotaReview(request,quota,'reviewer',{decision:'REJECT',expectedRevision:1,reason:'  not eligible '}),{requestId:'r',libraryId:'l',requestRevision:1,quotaRevision:'q1',reviewerId:'reviewer',decision:'REJECT',reason:'not eligible'});});
