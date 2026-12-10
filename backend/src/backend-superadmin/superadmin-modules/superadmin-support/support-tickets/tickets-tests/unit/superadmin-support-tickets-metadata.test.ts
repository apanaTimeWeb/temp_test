// RESPONSIBILITY: Superadmin module artifact for superadmin-support-tickets-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateTicketMetadata,isTenantVisibleMessage } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-domain/superadmin-support-tickets-metadata.domain.js';

test('validates only the actual create fields',()=>{assert.deepEqual(validateTicketMetadata(' Issue ',' Body ','High'),{subject:'Issue',description:'Body',priority:'High'});for(const x of ['urgent','UNKNOWN',null])assert.throws(()=>validateTicketMetadata('Issue','Body',x),/PRIORITY_INVALID/);assert.throws(()=>validateTicketMetadata('','Body','Low'),/SUBJECT_INVALID/);});
test('internal and ambiguous notes fail closed without invoking accessors',()=>{assert.equal(isTenantVisibleMessage({isInternalNote:false,senderRole:'tenant_admin'}),true);for(const x of [null,{}, {isInternalNote:true,senderRole:'support_agent'},{isInternalNote:'false',senderRole:'support_agent'},{isInternalNote:false,senderRole:'unknown'}])assert.equal(isTenantVisibleMessage(x),false);let called=false;const x={senderRole:'support_agent'};Object.defineProperty(x,'isInternalNote',{get(){called=true;return false;}});assert.equal(isTenantVisibleMessage(x),false);assert.equal(called,false);});
