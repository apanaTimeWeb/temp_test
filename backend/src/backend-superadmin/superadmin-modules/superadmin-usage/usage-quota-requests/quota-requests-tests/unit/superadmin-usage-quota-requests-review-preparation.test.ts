// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-review-preparation.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminUsageQuotaRequestsReviewPreparationService,type QuotaReviewReadPort} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-review-preparation.service.js';

const request={id:'r',libraryId:'l',resourceType:'BRANCH',unit:'branches',requestedLimit:'20',currentLimit:'10',status:'PENDING',revision:1,submittedById:'u'};
const quota={libraryId:'l',resourceType:'BRANCH',unit:'branches',currentLimit:'10',currentUsage:'12',revision:'q1'};
const port:QuotaReviewReadPort={authorize:async()=>({libraryId:'l',actorId:'reviewer'}),readPending:async()=>request,readQuota:async()=>quota};
const service=(p:Partial<QuotaReviewReadPort>={})=>new SuperadminUsageQuotaRequestsReviewPreparationService({...port,...p});
const proposal={decision:'APPROVE' as const,expectedRevision:1,approvedLimit:'15'};
test('authorized review prepared with current quota revision and no write',async()=>{const p=await service().prepare('l','r',proposal);assert.equal(p.reviewerId,'reviewer');assert.equal(p.quotaRevision,'q1');assert.equal(request.status,'PENDING');});
test('denial blocks request read',async()=>{let reads=0;await assert.rejects(service({authorize:async()=>null,readPending:async()=>{reads++;return request;}}).prepare('l','r',proposal),/FORBIDDEN/);assert.equal(reads,0);});
test('wrong request identity or scope blocks quota read',async()=>{let reads=0;await assert.rejects(service({readPending:async()=>({...request,id:'other'}),readQuota:async()=>{reads++;return quota;}}).prepare('l','r',proposal),/NOT_FOUND/);assert.equal(reads,0);});
test('missing or stale authority snapshot rejects',async()=>{await assert.rejects(service({readQuota:async()=>null}).prepare('l','r',proposal),/UNAVAILABLE/);await assert.rejects(service({readQuota:async()=>({...quota,currentLimit:'11'})}).prepare('l','r',proposal),/STALE/);});
test('review actor comes from authorization port not client',async()=>await assert.rejects(service({authorize:async()=>({libraryId:'l',actorId:'u'})}).prepare('l','r',proposal),/INVALID_REVIEW_ACTOR/));
test('reviewer and request are captured before quota lookup',async()=>{
 const auth={libraryId:'l',actorId:'reviewer'},pending={...request};
 const result=await service({authorize:async()=>auth,readPending:async()=>pending,readQuota:async()=>{auth.actorId='u';pending.libraryId='other';pending.id='other';pending.requestedLimit='11';return quota;}}).prepare('l','r',proposal);
 assert.equal(result.reviewerId,'reviewer');assert.equal(result.libraryId,'l');assert.equal(result.requestId,'r');
});
test('self-review cannot be laundered by later host mutation',async()=>{
 const auth={libraryId:'l',actorId:'u'};let calls=0;
 await assert.rejects(service({authorize:async()=>auth,readQuota:async()=>{calls++;auth.actorId='reviewer';return quota;}}).prepare('l','r',proposal),/INVALID_REVIEW_ACTOR/);assert.equal(calls,0);
});
test('non-string identities and malformed decisions reject before host reads',async()=>{
 let calls=0;const s=service({authorize:async()=>{calls++;return {libraryId:'l',actorId:'reviewer'};}});
 for(const id of [' ',null,{toString:()=> 'l'}])await assert.rejects(s.prepare(id as unknown as string,'r',proposal),/INPUT_INVALID/);
 await assert.rejects(s.prepare('l','r',null as unknown as typeof proposal),/INPUT_INVALID/);assert.equal(calls,0);
});
test('decision is captured once and malformed actors or quota revisions reject',async()=>{
 let reads=0;const changing={...proposal,get decision(){return ++reads===1?'APPROVE' as const:'REJECT' as const;}};
 const p=await service().prepare('l','r',changing as typeof proposal);assert.equal(p.decision,'APPROVE');assert.equal(reads,1);
 await assert.rejects(service({authorize:async()=>({libraryId:'l',actorId:' '})}).prepare('l','r',proposal),/FORBIDDEN/);
 await assert.rejects(service({readQuota:async()=>({...quota,revision:' '})}).prepare('l','r',proposal),/QUOTA_SCOPE_MISMATCH/);
});
test('unknown resource cannot be used for host quota lookup',async()=>{
 let calls=0;await assert.rejects(service({readPending:async()=>({...request,resourceType:'UNKNOWN'}),readQuota:async()=>{calls++;return quota;}}).prepare('l','r',proposal),/QUOTA_SCOPE_MISMATCH/);assert.equal(calls,0);
});
