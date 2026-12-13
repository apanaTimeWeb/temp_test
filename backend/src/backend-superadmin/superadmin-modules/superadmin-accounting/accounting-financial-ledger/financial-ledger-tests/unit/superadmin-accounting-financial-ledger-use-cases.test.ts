// RESPONSIBILITY: Behavioral unit tests for accounting-financial-ledger query service, PostgreSQL read repository, validation, and RAG projection (Rule 11, Rule 101).
// FLOW: node --test / tsc -> superadmin-accounting-financial-ledger-use-cases.test.ts -> QueryService | ReadRepository | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAccountingFinancialLedgerRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/accounting-financial-ledger-mappers/superadmin-accounting-financial-ledger-rag.mapper.js';
import { SuperadminAccountingFinancialLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';
import { SuperadminAccountingFinancialLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';
import { SuperadminAccountingFinancialLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-services/superadmin-accounting-financial-ledger-query.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const JOURNAL_ID = '22222222-2222-4222-8222-222222222222';
const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.accounting.ledger.view'],
} as const;

test('accounting-financial-ledger query lists balanced journals, builds pagination meta, and enforces permissions', async () => {
  const repo = new SuperadminAccountingFinancialLedgerReadRepository();
  repo.seed([
    {
      journalId: JOURNAL_ID,
      libraryId: LIB_ID,
      referenceType: 'INVOICE',
      referenceId: 'INV-2026-0001',
      totalDebitMinor: '590000',
      totalCreditMinor: '590000',
      currency: 'INR',
      postedAt: '2026-06-01T10:00:00.000Z',
    },
  ]);

  const query = new SuperadminAccountingFinancialLedgerQueryService(repo);
  const res = await query.listJournals(AUTHORIZED_ACTOR, { libraryId: LIB_ID, page: 1, limit: 20 });
  assert.equal(res.total, 1);
  assert.equal(res.balancedCount, 1);
  assert.equal(res.meta.page, 1);
  assert.equal(res.meta.totalPages, 1);

  await assert.rejects(
    () => query.listJournals(AUTHORIZED_ACTOR, { libraryId: 'not-a-uuid' }),
    /ACCOUNTING\.LEDGER\.VALIDATION_FAILED/,
  );

  await assert.rejects(
    () =>
      query.listJournals({
        actorId: 'superadmin-1',
        roleId: 'SUPERADMIN',
        permissions: [],
      }),
    /FORBIDDEN/,
  );
});

test('accounting-financial-ledger read repository executes parameterized PostgreSQL queries and never swallows DB errors', async () => {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      calls.push({ sql, params });
      if (sql.includes('count(*)::int AS total')) {
        return [{ total: 1 }];
      }
      return [
        {
          journal_id: JOURNAL_ID,
          library_id: LIB_ID,
          reference_type: 'INVOICE',
          reference_id: 'INV-2026-0002',
          total_debit_minor: '10000',
          total_credit_minor: '10000',
          currency: 'INR',
          posted_at: new Date('2026-06-02T00:00:00.000Z'),
        },
      ];
    },
  };

  const repo = new SuperadminAccountingFinancialLedgerReadRepository(mockDataSource as never);
  const page = await repo.listJournalsAsync({ libraryId: LIB_ID, page: 2, limit: 10 });
  assert.equal(page.total, 1);
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].referenceId, 'INV-2026-0002');
  assert.deepEqual(calls[0].params, [LIB_ID]);
  assert.deepEqual(calls[1].params, [LIB_ID, 10, 10]);

  const failingDataSource = {
    isInitialized: true,
    async query() {
      throw new Error('PG_CONNECTION_LOST');
    },
  };
  const failingRepo = new SuperadminAccountingFinancialLedgerReadRepository(failingDataSource as never);
  await assert.rejects(
    () => failingRepo.listJournalsAsync({ page: 1, limit: 20 }),
    (err: unknown) => err instanceof SuperadminAccountingFinancialLedgerInternalException,
  );
});

test('accounting-financial-ledger RAG mapper emits compact markdown projection', () => {
  const rag = SuperadminAccountingFinancialLedgerRagMapper.toRagDocument([
    {
      journalId: JOURNAL_ID,
      libraryId: LIB_ID,
      referenceType: 'INVOICE',
      referenceId: 'INV-2026-0001',
      totalDebitMinor: '590000',
      totalCreditMinor: '590000',
      currency: 'INR',
      postedAt: '2026-06-01T10:00:00.000Z',
    },
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);
  assert.ok(rag.document.includes('# Superadmin Financial Ledger Journals (1)'));
  assert.ok(rag.document.includes('INV-2026-0001'));
});
