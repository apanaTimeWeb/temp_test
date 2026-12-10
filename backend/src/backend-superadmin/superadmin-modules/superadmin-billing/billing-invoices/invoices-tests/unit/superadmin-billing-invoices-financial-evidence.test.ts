// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-financial-evidence.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {validatePaymentReceiptEvidence,validateFullCreditNoteEvidence,type PaymentReceiptEvidence,type CreditNoteEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-financial-evidence.domain.js';

const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333',d='44444444-4444-4444-8444-444444444444';
const p:PaymentReceiptEvidence={invoiceId:a,libraryId:b,journalId:c,currency:'INR',occurredAt:'2026-01-01T00:00:00.000Z',evidenceDigest:'a'.repeat(64),providerKey:'FIXTURE',providerAccountRef:'acct_fixture',providerReference:'tx_fixture',paymentMethod:'FIXTURE',amountMinor:'9007199254740993',feeMinor:'2',netAmountMinor:'9007199254740991'};
const credit:CreditNoteEvidence={invoiceId:a,libraryId:b,journalId:c,currency:'INR',occurredAt:p.occurredAt,evidenceDigest:p.evidenceDigest,amountMinor:'100',creditNoteNumber:'FIXTURE-CN',reason:'Fixture only',originalJournalId:d};
test('exact receipt arithmetic beyond safe integer',()=>assert.doesNotThrow(()=>validatePaymentReceiptEvidence(p)));
test('reject incorrect net and fee greater than gross',()=>{assert.throws(()=>validatePaymentReceiptEvidence({...p,netAmountMinor:'9007199254740992'}));assert.throws(()=>validatePaymentReceiptEvidence({...p,feeMinor:'9007199254740994'}));});
test('reject noncanonical or out of range amounts',()=>{for(const amountMinor of ['0','-1','01','1.0','9223372036854775808'])assert.throws(()=>validatePaymentReceiptEvidence({...p,amountMinor}));});
test('reject missing evidence digest, identity and malformed currency/date',()=>{for(const x of [{evidenceDigest:'x'},{libraryId:'other'},{currency:'inr'},{occurredAt:'yesterday'}])assert.throws(()=>validatePaymentReceiptEvidence({...p,...x}));});
test('reject invalid provider scope, reference and method',()=>{for(const x of [{providerKey:'unknown provider'},{providerAccountRef:''},{providerReference:'bad\u0000ref'},{paymentMethod:' x'}])assert.throws(()=>validatePaymentReceiptEvidence({...p,...x}));});
test('full credit note validation only',()=>{assert.doesNotThrow(()=>validateFullCreditNoteEvidence(credit,'100'));assert.throws(()=>validateFullCreditNoteEvidence(credit,'101'));assert.throws(()=>validateFullCreditNoteEvidence({...credit,originalJournalId:c},'100'));});
