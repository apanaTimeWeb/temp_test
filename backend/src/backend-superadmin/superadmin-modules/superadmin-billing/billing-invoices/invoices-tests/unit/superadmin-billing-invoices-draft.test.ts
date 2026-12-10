// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-draft.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {calculateDraftLineAmount,validateInvoiceDraft,type InvoiceDraft} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-invoice.domain.js';

const draft:InvoiceDraft={currency:'INR',subtotalMinor:'10000',discountMinor:'1000',taxMinor:'1620',amountMinor:'10620',cgstMinor:'810',sgstMinor:'810',igstMinor:null,lines:[{description:'Draft service',quantity:'2.5',unitRateMinor:'4000',lineAmountMinor:'10000',currency:'INR'}]};
test('exact minor arithmetic including values beyond JS safe integer',()=>{assert.equal(calculateDraftLineAmount('2.5','4000'),'10000');assert.equal(calculateDraftLineAmount('1','9007199254740993'),'9007199254740993');assert.doesNotThrow(()=>validateInvoiceDraft(draft));});
test('reject fractional minor units, overflow, negative and noncanonical amounts',()=>{for(const [q,r] of [['0.1','1'],['2','9223372036854775807'],['-1','1'],['1','0.1'],['1','01'],['0','1'],['1','9223372036854775808']])assert.throws(()=>calculateDraftLineAmount(q,r));});
test('reject currency, line, subtotal and grand total mismatch',()=>{assert.throws(()=>validateInvoiceDraft({...draft,lines:[{...draft.lines[0],currency:'USD'}]}));assert.throws(()=>validateInvoiceDraft({...draft,lines:[{...draft.lines[0],lineAmountMinor:'1'}]}));assert.throws(()=>validateInvoiceDraft({...draft,subtotalMinor:'9999'}));assert.throws(()=>validateInvoiceDraft({...draft,amountMinor:'10621'}));assert.throws(()=>validateInvoiceDraft({...draft,discountMinor:'10001'}));});
test('reject inconsistent or mixed GST estimates',()=>{assert.throws(()=>validateInvoiceDraft({...draft,cgstMinor:'809'}));assert.throws(()=>validateInvoiceDraft({...draft,igstMinor:'1620'}));assert.doesNotThrow(()=>validateInvoiceDraft({...draft,cgstMinor:null,sgstMinor:null,igstMinor:'1620'}));});
