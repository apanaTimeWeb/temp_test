// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-staff-payroll (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFPAYROLL_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/fixtures/admin-staff-payroll-8states.fixture.js';
import { createAdminStaffPayrollHarness } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/harness/admin-staff-payroll.harness.js';
import { mapAdminStaffPayrollListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';
import { AdminStaffPayrollRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll.repository.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';
const PAYROLL_ID = '44444444-4444-4444-8444-444444444444';

describe('AdminStaffPayroll unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSTAFFPAYROLL_8_STATES).length, 8);
    assert.equal(ADMINSTAFFPAYROLL_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminStaffPayrollHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminStaffPayrollListToRag(ADMINSTAFFPAYROLL_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-staff-payroll');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listPayrolls validates UUID/pagination and returns canonical meta', async () => {
    const repo = {
      listPayrolls: async () => ({ items: [], total: 0 }),
    } as unknown as AdminStaffPayrollRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, repo);

    await assert.rejects(() => service.listPayrolls('bad'), AdminStaffPayrollValidationException);
    await assert.rejects(() => service.listPayrolls(LIB_ID, BRANCH_ID, undefined, undefined, { page: 0 }), AdminStaffPayrollValidationException);

    const res = await service.listPayrolls(LIB_ID, BRANCH_ID, '2026-12', 'PENDING', { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('createPayroll computes BigInt netAmountMinor and rejects negative net salary', async () => {
    let capturedNet = '';
    const repo = {
      createPayroll: async (_m: EntityManager, input: Record<string, unknown>) => {
        capturedNet = String(input['netAmountMinor']);
        return { id: PAYROLL_ID, ...input, status: 'PENDING', createdAt: new Date().toISOString() };
      },
    } as unknown as AdminStaffPayrollRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, repo);

    await assert.rejects(
      () =>
        service.createPayroll(LIB_ID, {
          branchId: BRANCH_ID,
          staffId: STAFF_ID,
          payrollMonth: '2026-12',
          grossAmountMinor: '10000',
          deductionsMinor: '15000',
        }),
      AdminStaffPayrollValidationException,
    );

    const ok = await service.createPayroll(LIB_ID, {
      branchId: BRANCH_ID,
      staffId: STAFF_ID,
      payrollMonth: '2026-12',
      grossAmountMinor: '2500000',
      allowancesMinor: '200000',
      deductionsMinor: '100000',
      advanceSalaryDeductionMinor: '50000',
    });
    assert.equal(ok.success, true);
    assert.equal(capturedNet, '2550000');
  });

  it('disbursePayroll blocks non-PENDING entries with 409 Conflict', async () => {
    const repo = new AdminStaffPayrollRepository();
    const manager = {
      query: async () => [{ status: 'ON_HOLD', net_amount_minor: '10000', currency: 'INR' }],
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager),
    } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, repo);

    await assert.rejects(
      () => service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, BRANCH_ID),
      AdminStaffPayrollConflictException,
    );
  });

  it('strips bankDetails, transactionRef, and staffCode from RAG projection', () => {
    const rag = mapAdminStaffPayrollListToRag([
      {
        id: PAYROLL_ID,
        staffName: 'Pooja Verma',
        staffCode: 'STF-02',
        payrollMonth: '2026-12',
        netAmountMinor: '1760000',
        status: 'DISBURSED',
        transactionRef: 'NEFT123456',
        bankDetails: { accountNoMasked: 'XXXX8291', ifsc: 'SBIN0004812', bankName: 'SBI' },
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;

    assert.equal(rag[0]?.title, 'Pooja Verma');
    assert.equal('bankDetails' in rag[0]!.metadata, false);
    assert.equal('transactionRef' in rag[0]!.metadata, false);
    assert.equal('staffCode' in rag[0]!.metadata, false);
  });

  it('records transactional audit_logs on createPayroll and disbursePayroll', async () => {
    const audits: Array<{ operation: string; actorId?: string | null; resourceId: string }> = [];
    const sampleDomain = {
      id: PAYROLL_ID,
      libraryId: LIB_ID,
      branchId: BRANCH_ID,
      branchName: 'Main',
      staffId: STAFF_ID,
      staffName: 'Pooja Verma',
      staffCode: 'STF-02',
      roleLabel: 'Desk Assistant',
      bankDetails: { accountNoMasked: 'XXXX8291', ifsc: 'SBIN0004812', bankName: 'SBI' },
      payrollMonth: '2026-12',
      grossAmountMinor: '1800000',
      allowancesMinor: '120000',
      deductionsMinor: '60000',
      advanceSalaryDeductionMinor: '0',
      netAmountMinor: '1860000',
      currency: 'INR',
      status: 'PENDING',
      paymentMethod: null,
      transactionRef: null,
      attendanceStats: null,
      disbursedAt: null,
      revision: 1,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const repo = {
      createPayroll: async () => sampleDomain,
      disbursePayroll: async () => ({ ...sampleDomain, status: 'DISBURSED', paymentMethod: 'UPI' }),
      insertAuditLog: async (_m: EntityManager, entry: { operation: string; actorId?: string | null; resourceId: string }) => {
        audits.push(entry);
      },
    } as unknown as AdminStaffPayrollRepository;
    const ds = {
      isInitialized: true,
      manager: {},
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, repo);
    const actorId = '55555555-5555-4555-8555-555555555555';

    await service.createPayroll(
      LIB_ID,
      { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12', grossAmountMinor: '1800000' },
      actorId,
    );
    await service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI', transactionRef: 'UPI-999' }, BRANCH_ID, actorId);

    assert.deepEqual(audits.map((a) => a.operation), ['PAYROLL_CREATED', 'PAYROLL_DISBURSED']);
    assert.equal(audits[0]?.actorId, actorId);
    assert.equal(audits[1]?.resourceId, PAYROLL_ID);
  });
});
