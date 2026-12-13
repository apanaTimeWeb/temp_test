// RESPONSIBILITY: Superadmin module artifact for superadmin-webhooks-endpoints-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateEndpoint as validate } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-domain/superadmin-webhooks-endpoints-metadata.domain.js';

test('accepts catalog events and snapshots input',()=>{const e=['tenant.created','payment.success'];const v=validate('https://hooks.example.com/receive',e);e.push('invoice.overdue');assert.deepEqual(v.events,['tenant.created','payment.success']);assert.ok(Object.isFrozen(v.events));});
test('rejects unsafe URL syntax without doing DNS or network access',()=>{for(const u of ['http://hooks.example.com','https://127.0.0.1','https://[::1]','https://localhost','https://foo.internal','https://user@hooks.example.com','https://hooks.example.com?a=b','https://hooks.example.com:8443','https://0x7f000001'])assert.throws(()=>validate(u,['tenant.created']));});
test('rejects unknown, duplicate, empty and sparse event selections',()=>{for(const e of [[],['unknown'],['tenant.created','tenant.created'],new Array(1)])assert.throws(()=>validate('https://hooks.example.com',e),/EVENTS_INVALID/);});
