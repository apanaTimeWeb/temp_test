// RESPONSIBILITY: Dependency-free domain regression suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {toMinorUnits,validateDraft,type OnboardingDraft} from '../../src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-onboarding-state.domain.ts';
import {validateBranchStatus} from '../../src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-branch.domain.ts';
import {validateAssignmentInterval} from '../../src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-manager-assignment.domain.ts';
test('exact minor units and rejection of invalid amounts',()=>{
  assert.equal(toMinorUnits(123.45),'12345');assert.equal(toMinorUnits(0),'0');assert.equal(toMinorUnits(1.2),'120');
  for(const v of [-1,0.001,NaN,Infinity,1e20])assert.throws(()=>toMinorUnits(v));
});
test('draft rejects malformed times, seats and money',()=>{
  const now=new Date();const d:OnboardingDraft={id:'draft',libraryId:null,createdById:'actor',libraryName:'Test library',address:'Test address',city:'Patna',gst:null,seatCount:10,seatPrefix:'A',shiftDraft:[{name:'Morning',start:'08:00',end:'12:00'}],planDraft:[{name:'Monthly',days:30,priceMinor:'100000',currency:'INR'}],workflowView:'overview',revision:0,createdAt:now,updatedAt:now,deletedAt:null};
  assert.doesNotThrow(()=>validateDraft(d));assert.throws(()=>validateDraft({...d,seatCount:10000}));
  assert.throws(()=>validateDraft({...d,shiftDraft:[{name:'Bad',start:'12:00',end:'08:00'}]}));
  assert.throws(()=>validateDraft({...d,planDraft:[{name:'Bad',days:1,priceMinor:'0.1',currency:'INR'}]}));
});
test('branch status and assignment interval validation',()=>{
  assert.equal(validateBranchStatus('active'),'active');assert.throws(()=>validateBranchStatus('unknown'));
  const a=new Date('2026-01-01T00:00:00Z'),b=new Date('2026-01-02T00:00:00Z');
  assert.doesNotThrow(()=>validateAssignmentInterval(a,b));assert.doesNotThrow(()=>validateAssignmentInterval(a,null));assert.throws(()=>validateAssignmentInterval(b,a));assert.throws(()=>validateAssignmentInterval(a,a));
});
