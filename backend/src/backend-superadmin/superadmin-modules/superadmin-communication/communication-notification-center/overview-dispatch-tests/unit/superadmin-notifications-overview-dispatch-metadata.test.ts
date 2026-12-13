// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-overview-dispatch-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateDispatchTarget,validateDispatchChannels } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-domain/superadmin-notifications-overview-dispatch-metadata.domain.js';

const l='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002';
test('validates four scopes without implying recipient authorization',()=>{for(const a of [['GLOBAL',null,null,null],['ACCOUNT_SPECIFIC',l,null,null],['BRANCH_SPECIFIC',l,b,null],['ROLE_SPECIFIC',null,null,'ALL_ROLES']])assert.doesNotThrow(()=>validateDispatchTarget(...a as [unknown,unknown,unknown,unknown]));for(const a of [['GLOBAL',l,null,null],['BRANCH_SPECIFIC',l,null,null],['ROLE_SPECIFIC',null,null,null],['ACCOUNT_SPECIFIC','alias',null,null],['GLOBAL',null,null,'ALL_ROLES']])assert.throws(()=>validateDispatchTarget(...a as [unknown,unknown,unknown,unknown]),/INVALID/);});
test('rejects duplicate, missing and unsupported channels',()=>{assert.deepEqual(validateDispatchChannels(['SMS','EMAIL']),['SMS','EMAIL']);for(const x of [[],['SMS','SMS'],['PUSH'],new Array(1)])assert.throws(()=>validateDispatchChannels(x),/INVALID/);});
