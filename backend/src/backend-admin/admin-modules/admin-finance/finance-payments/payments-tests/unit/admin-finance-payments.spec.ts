// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-payments (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEPAYMENTS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-8states.fixture.js';
import { createAdminFinancePaymentsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/harness/admin-finance-payments.harness.js';
import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import { AdminFinancePaymentsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';
import { AdminFinancePaymentsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinancePayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEPAYMENTS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinancePaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinancePaymentsListToRag(ADMINFINANCEPAYMENTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-payments');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '4' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper());
    const service = new AdminFinancePaymentsService(mockDs, repo);

    await assert.rejects(() => service.listPayments(undefined), AdminFinancePaymentsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listPayments(libraryId, undefined, 'PAID', 'UPI', 2, 10, 'REC-');
    assert.equal(res.meta?.total, 4);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[0]?.sql.includes('JOIN public.admin_members m'), true);
    assert.equal(queries[0]?.sql.includes('JOIN public.branches b'), true);
  });

  it('hydrates joined studentName, smartId, branchName and strips studentPhone/studentEmail from RAG output', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const memberId = '33333333-3333-4333-8333-333333333333';
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [{
          id: '44444444-4444-4444-8444-444444444444',
          library_id: libraryId,
          branch_id: branchId,
          receipt_number: 'REC-2026-10001',
          member_id: memberId,
          student_name: 'Neha Sharma',
          smart_id: 'SL-009',
          student_phone: '9876543210',
          student_email: 'neha@example.com',
          branch_name: 'South Wing',
          coupon_id: null,
          payment_date: '2026-04-10',
          amount_minor: '150000',
          late_fee_minor: '5000',
          currency: 'INR',
          mode: 'UPI',
          txn_id: 'UPI12345',
          received_by: 'Admin',
          status: 'PAID',
          remark: 'Monthly plan',
          created_at: '2026-04-10T10:00:00.000Z',
        }];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(mockDs, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));
    const res = await service.listPayments(libraryId, branchId);
    assert.equal(res.data[0]?.studentName, 'Neha Sharma');
    assert.equal(res.data[0]?.smartId, 'SL-009');
    assert.equal(res.data[0]?.branchName, 'South Wing');
    assert.equal(res.data[0]?.studentPhone, '9876543210');

    const rag = mapAdminFinancePaymentsListToRag(res.data) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('studentPhone' in rag[0].metadata, false);
    assert.equal('studentEmail' in rag[0].metadata, false);
  });

  it('executes createPayment and reversePayment inside transactions and rejects missing member', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const memberId = '33333333-3333-4333-8333-333333333333';
    const paymentId = '44444444-4444-4444-8444-444444444444';
    const executedSql: string[] = [];
    let memberFound = false;

    const txManager = {
      query: async (sql: string) => {
        executedSql.push(sql);
        if (sql.includes('INSERT INTO public.admin_payments')) {
          return [{
            id: paymentId,
            library_id: libraryId,
            branch_id: branchId,
            receipt_number: 'REC-2026-99999',
            member_id: memberId,
            student_name: 'Neha Sharma',
            smart_id: 'SL-009',
            student_phone: '9876543210',
            student_email: 'neha@example.com',
            branch_name: 'South Wing',
            coupon_id: null,
            payment_date: '2026-04-10',
            amount_minor: '150000',
            late_fee_minor: '0',
            currency: 'INR',
            mode: 'CASH',
            txn_id: null,
            received_by: null,
            status: 'PAID',
            remark: null,
            created_at: '2026-04-10T10:00:00.000Z',
          }];
        }
        if (sql.includes('UPDATE public.admin_payments')) {
          return [[{
            id: paymentId,
            library_id: libraryId,
            branch_id: branchId,
            receipt_number: 'REC-2026-99999',
            member_id: memberId,
            student_name: 'Neha Sharma',
            smart_id: 'SL-009',
            student_phone: '9876543210',
            student_email: 'neha@example.com',
            branch_name: 'South Wing',
            coupon_id: null,
            payment_date: '2026-04-10',
            amount_minor: '150000',
            late_fee_minor: '0',
            currency: 'INR',
            mode: 'CASH',
            txn_id: null,
            received_by: null,
            status: 'REVERSED',
            remark: null,
            created_at: '2026-04-10T10:00:00.000Z',
          }], 1];
        }
        if (sql.includes('FROM public.admin_members')) return memberFound ? [{ id: memberId }] : [];
        return [];
      },
    } as unknown as EntityManager;

    const mockDs = {
      isInitialized: true,
      manager: txManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager),
    } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(mockDs, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));

    await assert.rejects(() =>
      service.createPayment(libraryId, {
        branchId,
        memberId,
        paymentDate: '2026-04-10',
        amountMinor: 150000,
        mode: 'CASH',
      }),
    );

    memberFound = true;
    const created = await service.createPayment(libraryId, {
      branchId,
      memberId,
      paymentDate: '2026-04-10',
      amountMinor: 150000,
      mode: 'CASH',
    });
    assert.equal(created.data.studentName, 'Neha Sharma');
    assert.equal(executedSql.some((s) => s.includes('INSERT INTO public.ledger_entries')), true);

    const reversed = await service.reversePayment(libraryId, paymentId, branchId);
    assert.equal(reversed.data.status, 'REVERSED');
  });
});
