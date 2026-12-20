// RESPONSIBILITY: Unit specification covering 8 states, BigInt arithmetic, actor checks, RAG envelope, ledger, PG enum casts, audit/outbox, and conflict handling for admin-staff-payroll.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFPAYROLL_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/fixtures/admin-staff-payroll-8states.fixture.js';
import { createAdminStaffPayrollHarness } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/harness/admin-staff-payroll.harness.js';
import { mapAdminStaffPayrollListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';
import { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollUnauthorizedException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';
const PAYROLL_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: '55555555-5555-4555-8555-555555555555', actorRole: 'ADMIN' };

describe('AdminStaffPayroll unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSTAFFPAYROLL_8_STATES).length, 8);
    assert.equal(ADMINSTAFFPAYROLL_8_STATES.empty.total, 0);
    const meta = createAdminStaffPayrollHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and preserves response envelope on ?format=rag', () => {
    const rag = mapAdminStaffPayrollListToRag({
      success: true,
      message: 'ADMIN.STAFF_PAYROLL_LISTED',
      statusCode: 200,
      requestId: 'req-1',
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      data: [{
        id: PAYROLL_ID, staffName: 'Pooja Verma', staffCode: 'STF-02', payrollMonth: '2026-12',
        netAmountMinor: '1760000', status: 'DISBURSED', transactionRef: 'NEFT123456',
        bankDetails: { accountNoMasked: 'XXXX8291', ifsc: 'SBIN0004812', bankName: 'SBI' },
      }],
    }) as { success: boolean; format: string; data: Array<{ title: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.success, true);
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].title, 'Pooja Verma');
    assert.equal('bankDetails' in rag.data[0].metadata, false);
    assert.equal('transactionRef' in rag.data[0].metadata, false);
    assert.equal('staffCode' in rag.data[0].metadata, false);
  });

  it('enforces actor 401, BigInt net calculation, negative reject, and driverError 23505->409', async () => {
    let capturedNet = '';
    const audits: string[] = [];
    const outbox: string[] = [];
    const readRepo = {
      listPayrolls: async () => ({ items: [], total: 0 }),
      staffBelongsToBranch: async () => true,
      hasDuplicatePayroll: async () => false,
    } as unknown as AdminStaffPayrollReadRepository;
    const writeRepo = {
      createPayroll: async (_m: EntityManager, input: Record<string, unknown>) => {
        capturedNet = String(input['netAmountMinor']);
        if (input['payrollMonth'] === '2026-11') throw { driverError: { code: '23505' } };
        return { id: PAYROLL_ID, ...input, status: 'PENDING', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      },
      writeAuditLog: async (_m: EntityManager, e: { operation: string }) => { audits.push(e.operation); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { outbox.push(e.eventType); },
    } as unknown as AdminStaffPayrollWriteRepository;
    const ds = { isInitialized: true, manager: {}, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.listPayrolls('bad'), AdminStaffPayrollValidationException);
    await assert.rejects(() => service.createPayroll(LIB_ID, {}), AdminStaffPayrollUnauthorizedException);
    await assert.rejects(
      () => service.createPayroll(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12', grossAmountMinor: '10000', deductionsMinor: '15000' }, ACTOR),
      AdminStaffPayrollValidationException,
    );
    await assert.rejects(
      () => service.createPayroll(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-11', grossAmountMinor: '10000' }, ACTOR),
      AdminStaffPayrollConflictException,
    );

    const ok = await service.createPayroll(LIB_ID, {
      branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12',
      grossAmountMinor: '2500000', allowancesMinor: '200000', deductionsMinor: '100000', advanceSalaryDeductionMinor: '50000',
    }, ACTOR);
    assert.equal(ok.success, true);
    assert.equal(capturedNet, '2550000');
    assert.deepEqual(audits, ['ADMIN.STAFF_PAYROLL.CREATED']);
    assert.deepEqual(outbox, ['ADMIN.STAFF_PAYROLL.CREATED']);
  });

  it('disbursePayroll blocks non-PENDING entries with 409, writes double-entry ledger, audit & outbox', async () => {
    const audits: string[] = [];
    const outbox: string[] = [];
    const ledgerCalls: bigint[] = [];
    const readRepo = {
      findPayrollForUpdate: async (_m: EntityManager, _l: string, id: string) =>
        id === PAYROLL_ID
          ? { id, branch_id: BRANCH_ID, status: 'ON_HOLD', net_amount_minor: '10000', currency: 'INR' }
          : { id, branch_id: BRANCH_ID, status: 'PENDING', net_amount_minor: '1860000', currency: 'INR' },
    } as unknown as AdminStaffPayrollReadRepository;
    const writeRepo = {
      markDisbursed: async (_m: EntityManager, _l: string, id: string) => ({
        id, libraryId: LIB_ID, branchId: BRANCH_ID, staffId: STAFF_ID, netAmountMinor: '1860000', currency: 'INR', status: 'DISBURSED',
      }),
      writeDoubleEntryLedger: async (_m: EntityManager, _l: string, amt: bigint) => { ledgerCalls.push(amt); },
      writeAuditLog: async (_m: EntityManager, e: { operation: string }) => { audits.push(e.operation); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { outbox.push(e.eventType); },
    } as unknown as AdminStaffPayrollWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, BRANCH_ID), AdminStaffPayrollUnauthorizedException);
    await assert.rejects(() => service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, BRANCH_ID, ACTOR), AdminStaffPayrollConflictException);

    await service.disbursePayroll(LIB_ID, { payrollId: '66666666-6666-4666-8666-666666666666', paymentMethod: 'UPI', transactionRef: 'UPI-1' }, BRANCH_ID, ACTOR);
    assert.deepEqual(ledgerCalls, [1860000n]);
    assert.deepEqual(audits, ['ADMIN.STAFF_PAYROLL.DISBURSED']);
    assert.deepEqual(outbox, ['ADMIN.STAFF_PAYROLL.DISBURSED']);
  });

  it('uses explicit PG enum casts, FOR UPDATE, deterministic tie-breaker, and balanced DEBIT/CREDIT SQL', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffPayrollReadRepository();
    const writeRepo = new AdminStaffPayrollWriteRepository();
    await readRepo.listPayrolls(manager, LIB_ID, BRANCH_ID, '2026-12', 'PENDING', 10, 0);
    await readRepo.findPayrollForUpdate(manager, LIB_ID, PAYROLL_ID, BRANCH_ID);
    await writeRepo.writeDoubleEntryLedger(manager, LIB_ID, 50000n, 'INR');

    const joined = sqls.join('\n');
    assert.match(joined, /::public\.admin_staff_payrolls_status_enum/);
    assert.match(joined, /ORDER BY p\.payroll_month DESC, p\.created_at DESC, p\.id DESC/);
    assert.match(joined, /FOR UPDATE/);
    assert.match(joined, /'STAFF_PAYROLL_EXPENSE', 'DEBIT'/);
    assert.match(joined, /'CASH_RECEIPTS', 'CREDIT'/);
  });
});
