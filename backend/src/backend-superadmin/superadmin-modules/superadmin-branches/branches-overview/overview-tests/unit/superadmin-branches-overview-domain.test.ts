// RESPONSIBILITY: Dependency-free domain regression suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBranchStatus} from '../../overview-domain/superadmin-branches-overview-branch.domain.ts';
import {validateAssignmentInterval} from '../../overview-domain/superadmin-branches-overview-manager-assignment.domain.ts';
test('branch status and assignment interval validation',()=>{
  assert.equal(validateBranchStatus('active'),'active');assert.throws(()=>validateBranchStatus('unknown'));
  const a=new Date('2026-01-01T00:00:00Z'),b=new Date('2026-01-02T00:00:00Z');
  assert.doesNotThrow(()=>validateAssignmentInterval(a,b));assert.doesNotThrow(()=>validateAssignmentInterval(a,null));assert.throws(()=>validateAssignmentInterval(b,a));assert.throws(()=>validateAssignmentInterval(a,a));
});
