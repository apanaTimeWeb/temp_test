// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-templates-metadata.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateTemplateChannels,validateTemplateVariables,validateVariant } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-domain/superadmin-notifications-templates-metadata.domain.js';

test('validates template selection and exact variable vocabulary',()=>{const v=['EMAIL','SMS'];const r=validateTemplateChannels(v);v.push('WHATSAPP');assert.deepEqual(r,['EMAIL','SMS']);assert.ok(Object.isFrozen(r));assert.deepEqual(validateTemplateVariables(['library_name','amount']),['library_name','amount']);for(const x of [['EMAIL','EMAIL'],['UNKNOWN'],[],new Array(1)])assert.throws(()=>validateTemplateChannels(x),/INVALID/);for(const x of [['x','x'],['{{secret}}'],['a b'],new Array(1)])assert.throws(()=>validateTemplateVariables(x),/INVALID/);});
test('rejects non-email subject and CRLF injection',()=>{assert.deepEqual(validateVariant('EMAIL','Subject','Body'),{channel:'EMAIL',subject:'Subject',body:'Body'});assert.throws(()=>validateVariant('SMS','Subject','Body'),/SUBJECT_INVALID/);assert.throws(()=>validateVariant('EMAIL','Hi\r\nBcc: x','Body'),/SUBJECT_INVALID/);});
