// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-security-deposits (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/fixtures/admin-finance-security-deposits-8states.fixture.js';
import { createAdminFinanceSecurityDepositsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/harness/admin-finance-security-deposits.harness.js';
import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import { AdminFinanceSecurityDepositsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';
import { AdminFinanceDepositsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceSecurityDeposits unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.equal(ADMINFINANCESECURITYDEPOSITS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceSecurityDepositsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceSecurityDepositsListToRag(ADMINFINANCESECURITYDEPOSITS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-security-deposits');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinanceSecurityDepositsRepository(new AdminFinanceSecurityDepositsMapper());
    const service = new AdminFinanceSecurityDepositsService(mockDs, repo);

    await assert.rejects(() => service.listDeposits(undefined), AdminFinanceDepositsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listDeposits(libraryId, undefined, 'HELD', 2, 10, 'A-12');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });

  it('hydrates joined member/branch fields, strips studentPhone in RAG, supports partial HELD deduction, and splits REFUNDED ledger entries accurately', async () => {
    const ledgerInserts: Array<{ sql: string; params: unknown[] }> = [];
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const depositId = '33333333-3333-4333-8333-333333333333';
    const memberId = '44444444-4444-4444-8444-444444444444';

    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        if (sql.includes('FROM public.admin_security_deposits sd')) {
          return [{
            id: depositId,
            library_id: libraryId,
            branch_id: branchId,
            branch_name: 'Central Library',
            member_id: memberId,
            student_name: 'Neha Gupta',
            smart_id: 'SL-202',
            student_phone: '9876543210',
            deposit_amount_minor: '200000',
            deduction_amount_minor: '0',
            currency: 'INR',
            deduction_reason: null,
            collected_by: 'Admin',
            collected_date: '2026-04-01',
            refunded_date: null,
            seat_code: 'B-09',
            status: 'HELD',
            created_at: new Date('2026-04-01T10:00:00Z'),
          }];
        }
        if (sql.includes('UPDATE public.admin_security_deposits')) {
          const nextStatus = String(params[2]);
          const nextDeduction = String(params[3]);
          return [[{
            id: depositId,
            library_id: libraryId,
            branch_id: branchId,
            branch_name: 'Central Library',
            member_id: memberId,
            student_name: 'Neha Gupta',
            smart_id: 'SL-202',
            student_phone: '9876543210',
            deposit_amount_minor: '200000',
            deduction_amount_minor: nextDeduction,
            currency: 'INR',
            deduction_reason: params[4],
            collected_by: 'Admin',
            collected_date: '2026-04-01',
            refunded_date: nextStatus === 'HELD' ? null : '2026-04-12',
            seat_code: 'B-09',
            status: nextStatus,
            created_at: new Date('2026-04-01T10:00:00Z'),
          }], 1];
        }
        if (sql.includes('INSERT INTO public.ledger_entries')) {
          ledgerInserts.push({ sql, params });
          return [];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;
    const repo = new AdminFinanceSecurityDepositsRepository(new AdminFinanceSecurityDepositsMapper());
    const service = new AdminFinanceSecurityDepositsService(mockDs, repo);

    const listed = await service.listDeposits(libraryId, branchId, undefined, 1, 50, 'Neha', '2026-04-01', '2026-04-30');
    assert.equal(listed.data[0].studentName, 'Neha Gupta');
    assert.equal(listed.data[0].smartId, 'SL-202');
    assert.equal(listed.data[0].branchName, 'Central Library');

    const rag = mapAdminFinanceSecurityDepositsListToRag(listed.data) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('studentPhone' in rag[0].metadata, false);

    // Partial deduction while HELD: stays HELD and writes 0 settlement ledger entries
    const deducted = await service.settleDeposit(libraryId, depositId, {
      status: 'HELD',
      deductionAmountMinor: 50000,
      deductionReason: 'Locker Key Lost',
    });
    assert.equal(deducted.data.status, 'HELD');
    assert.equal(deducted.data.deductionAmountMinor, '50000');
    assert.equal(ledgerInserts.length, 0);

    // Final settlement REFUNDED: splits 200000 liability -> 150000 CASH_RECEIPTS + 50000 DEPOSIT_FORFEIT_INCOME
    const refunded = await service.settleDeposit(libraryId, depositId, {
      status: 'REFUNDED',
      deductionAmountMinor: 50000,
      deductionReason: 'Locker Key Lost',
      refundedDate: '2026-04-12',
    });
    assert.equal(refunded.data.status, 'REFUNDED');
    assert.equal(ledgerInserts.length, 3);
    assert.ok(ledgerInserts[0].sql.includes('SECURITY_DEPOSIT_LIABILITY'));
    assert.equal(ledgerInserts[0].params[3], '200000');
    assert.ok(ledgerInserts[1].sql.includes('CASH_RECEIPTS'));
    assert.equal(ledgerInserts[1].params[3], '150000');
    assert.ok(ledgerInserts[2].sql.includes('DEPOSIT_FORFEIT_INCOME'));
    assert.equal(ledgerInserts[2].params[3], '50000');
  });
});
