// RESPONSIBILITY: Superadmin module artifact for superadmin-accounting-financial-ledger-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAccountingFinancialLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';
import { SuperadminAccountingFinancialLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-services/superadmin-accounting-financial-ledger-query.service.js';

test('accounting-financial-ledger query lists balanced journals and enforces permissions', () => {
  const repo = new SuperadminAccountingFinancialLedgerReadRepository();
  repo.seed([
    {
      journalId: 'jrn-01',
      libraryId: 'lib-01',
      referenceType: 'INVOICE',
      referenceId: 'INV-2026-0001',
      totalDebitMinor: '590000',
      totalCreditMinor: '590000',
      currency: 'INR',
      postedAt: '2026-06-01T10:00:00.000Z',
    },
  ]);

  const query = new SuperadminAccountingFinancialLedgerQueryService(repo);
  const res = query.listJournals(
    {
      actorId: 'superadmin-1',
      roleId: 'SUPERADMIN',
      permissions: ['superadmin.accounting.ledger.view'],
    },
    'lib-01',
  );
  assert.equal(res.total, 1);
  assert.equal(res.balancedCount, 1);

  assert.throws(
    () =>
      query.listJournals({
        actorId: 'superadmin-1',
        roleId: 'SUPERADMIN',
        permissions: [],
      }),
    /FORBIDDEN/,
  );
});
