// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-delivery-logs-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateAttemptMetadata } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-domain/superadmin-notifications-delivery-logs-metadata.domain.js';

test('accepts only safe attempt metadata and bounded attempt numbers',()=>{assert.deepEqual(validateAttemptMetadata('SMS',1,'FAILED','TIMEOUT'),{channel:'SMS',attemptNumber:1,status:'FAILED',failureCode:'TIMEOUT'});for(const a of [['SMS',0,'SENT',null],['SMS',2147483648,'SENT',null],['PUSH',1,'SENT',null],['SMS',1,'PENDING',null],['SMS',1,'DELIVERED','TIMEOUT'],['SMS',1,'FAILED','raw provider response']])assert.throws(()=>validateAttemptMetadata(...a as [unknown,unknown,unknown,unknown]),/INVALID/);});
