// RESPONSIBILITY: Superadmin module artifact for superadmin-accounting-financial-ledger-journal.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {validateJournal,reverseJournalLines,type LedgerJournal} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';

const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
const j:LedgerJournal={libraryId:a,currency:'INR',reference:'TEST',sourceType:'FIXTURE',sourceId:c,occurredAt:'2026-01-01T00:00:00.000Z',reversalOfId:null,lines:[{accountId:a,direction:'DEBIT',amountMinorUnits:'9007199254740993'},{accountId:b,direction:'CREDIT',amountMinorUnits:'9007199254740993'}]};
test('balanced exact integers above JS safe integer',()=>assert.doesNotThrow(()=>validateJournal(j)));
test('reject unbalanced, empty or same-account journals',()=>{assert.throws(()=>validateJournal({...j,lines:[]}));assert.throws(()=>validateJournal({...j,lines:[j.lines[0],{...j.lines[1],amountMinorUnits:'9007199254740992'}]}));assert.throws(()=>validateJournal({...j,lines:[j.lines[0],{...j.lines[1],accountId:a}]}));});
test('reject zero, negative, decimal and bigint overflow',()=>{for(const amountMinorUnits of ['0','-1','1.2','9223372036854775808','01'])assert.throws(()=>validateJournal({...j,lines:j.lines.map(l=>({...l,amountMinorUnits}))}));});
test('reject malformed scope, time and currency',()=>{assert.throws(()=>validateJournal({...j,libraryId:'other'}));assert.throws(()=>validateJournal({...j,occurredAt:'yesterday'}));assert.throws(()=>validateJournal({...j,currency:'inr'}));});
test('reversal inverts directions without changing amounts or original',()=>{const lines=reverseJournalLines(j.lines);assert.equal(lines[0].direction,'CREDIT');assert.equal(lines[1].direction,'DEBIT');assert.equal(lines[0].amountMinorUnits,j.lines[0].amountMinorUnits);assert.equal(j.lines[0].direction,'DEBIT');assert.doesNotThrow(()=>validateJournal({...j,lines,reversalOfId:c}));});
