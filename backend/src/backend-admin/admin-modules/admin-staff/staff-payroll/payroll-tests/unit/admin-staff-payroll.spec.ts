// RESPONSIBILITY: Unit specification covering 8 states, BigInt arithmetic, actor checks, RAG envelope, ledger, PG enum casts, audit/outbox, and conflict handling for admin-staff-payroll.

import 'reflect-metadata';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Logger } from '@nestjs/common';

import { AdminStaffPayrollCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-command.controller.js';
import { ADMINSTAFFPAYROLL_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/fixtures/admin-staff-payroll-8states.fixture.js';
import { createAdminStaffPayrollHarness } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-tests/harness/admin-staff-payroll.harness.js';
import { mapAdminStaffPayrollListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';
import { mapAdminPayrollRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';
import { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import { queryPayrollStaffOptions } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-options.repository.js';
import { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollForbiddenException,
  AdminStaffPayrollNotFoundException,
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
        id: PAYROLL_ID, staffName: 'Pooja Verma', staffCode: 'STF-02', staffPhone: '9999999999', phone_number: '9999999999', createdBy: ACTOR.actorId,
        payrollMonth: '2026-12', grossAmountMinor: '2000000', allowancesMinor: '100000',
        advanceSalaryDeductionMinor: '50000', netAmountMinor: '1760000', status: 'DISBURSED', transactionRef: 'NEFT123456',
        bankDetails: { accountNoMasked: 'XXXX8291', ifsc: 'SBIN0004812', bankName: 'SBI' },
        attendanceSummary: { absentDays: 1, suggestedLopMinor: '60000' },
      }],
    }) as { success: boolean; format: string; data: Array<{ title: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.success, true);
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].title, '2026-12');
    assert.equal('staffName' in rag.data[0].metadata, false);
    assert.equal('bankDetails' in rag.data[0].metadata, false);
    assert.equal('transactionRef' in rag.data[0].metadata, false);
    assert.equal('staffCode' in rag.data[0].metadata, false);
    assert.equal('staffPhone' in rag.data[0].metadata, false);
    assert.equal('phone_number' in rag.data[0].metadata, false);
    assert.equal('createdBy' in rag.data[0].metadata, false);
    assert.equal('netAmountMinor' in rag.data[0].metadata, false);
    assert.equal('grossAmountMinor' in rag.data[0].metadata, false);
    assert.equal('allowancesMinor' in rag.data[0].metadata, false);
    assert.equal('advanceSalaryDeductionMinor' in rag.data[0].metadata, false);
    const attSummary = rag.data[0].metadata.attendanceSummary as Record<string, unknown>;
    assert.equal(attSummary.absentDays, 1);
    assert.equal('suggestedLopMinor' in attSummary, false);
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
          : { id, branch_id: BRANCH_ID, status: 'PENDING', net_amount_minor: '1860000', currency: 'INR', staff_bank_details: { upiId: 'staff@okaxis' } },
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
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffPayrollReadRepository();
    const writeRepo = new AdminStaffPayrollWriteRepository();
    await readRepo.listPayrolls(manager, LIB_ID, BRANCH_ID, '2026-12', 'PENDING', 10, 0);
    await readRepo.findPayrollForUpdate(manager, LIB_ID, PAYROLL_ID, BRANCH_ID);
    await writeRepo.writeDoubleEntryLedger(manager, LIB_ID, 50000n, 'INR');
    await writeRepo.writeDoubleEntryLedger(manager, LIB_ID, 50000n, 'INR', 'UPI');

    const joined = calls.map((c) => c.sql).join('\n');
    assert.match(joined, /::public\.admin_staff_payrolls_status_enum/);
    assert.match(joined, /ORDER BY p\.payroll_month DESC, p\.created_at DESC, p\.id DESC/);
    assert.match(joined, /FOR UPDATE/);
    assert.match(joined, /'STAFF_PAYROLL_EXPENSE', 'DEBIT'/);
    assert.match(joined, /\$7, 'CREDIT'/);
    const ledgerCalls = calls.filter((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerCalls[0]?.params[6], 'CASH_RECEIPTS');
    assert.equal(ledgerCalls[1]?.params[6], 'UPI_CLEARING');
  });

  it('enforces AD-U30-B03 maker-checker/self-disbursal 403 and AD-U30-B05 canonical baseSalaryMinor formula', async () => {
    let savedNet = '';
    let savedGross = '';
    let savedCreatedBy = '';
    const readRepo = {
      staffBelongsToBranch: async () => true,
      hasDuplicatePayroll: async () => false,
      findPayrollForUpdate: async (_m: EntityManager, _l: string, id: string) => {
        if (id === '77777777-7777-4777-8777-777777777777') {
          return { id, branch_id: BRANCH_ID, status: 'PENDING', net_amount_minor: '1000', currency: 'INR', created_by: '99999999-9999-4999-8999-999999999999', staff_master_user_id: ACTOR.actorId };
        }
        return { id, branch_id: BRANCH_ID, status: 'PENDING', net_amount_minor: '1000', currency: 'INR', created_by: ACTOR.actorId, staff_master_user_id: '88888888-8888-4888-8888-888888888888', staff_bank_details: { upiId: 'staff@okaxis' } };
      },
    } as unknown as AdminStaffPayrollReadRepository;
    const writeRepo = {
      createPayroll: async (_m: EntityManager, input: Record<string, unknown>) => {
        savedGross = String(input['grossAmountMinor']);
        savedNet = String(input['netAmountMinor']);
        savedCreatedBy = String(input['createdBy']);
        return { id: PAYROLL_ID, ...input, status: 'PENDING', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      },
      markDisbursed: async (_m: EntityManager, _l: string, id: string) => ({
        id, libraryId: LIB_ID, branchId: BRANCH_ID, staffId: STAFF_ID, netAmountMinor: '1000', currency: 'INR', status: 'DISBURSED',
      }),
      writeDoubleEntryLedger: async () => 'j-1',
      writeAuditLog: async () => undefined,
      writeOutboxEvent: async () => undefined,
    } as unknown as AdminStaffPayrollWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, readRepo, writeRepo);

    // Self-disbursal blocked even for LIBRARY_OWNER
    await assert.rejects(
      () => service.disbursePayroll(LIB_ID, { payrollId: '77777777-7777-4777-8777-777777777777', paymentMethod: 'UPI' }, BRANCH_ID, { actorId: ACTOR.actorId, actorRole: 'LIBRARY_OWNER' }),
      AdminStaffPayrollForbiddenException,
    );
    // Maker === checker blocked for ADMIN
    await assert.rejects(
      () => service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, BRANCH_ID, ACTOR),
      AdminStaffPayrollForbiddenException,
    );
    // LIBRARY_OWNER can approve ADMIN-created payroll
    const ownerOk = await service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, BRANCH_ID, { actorId: ACTOR.actorId, actorRole: 'LIBRARY_OWNER' });
    assert.equal(ownerOk.success, true);

    // Canonical baseSalaryMinor rejects mismatched grossAmountMinor
    await assert.rejects(
      () => service.createPayroll(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12', baseSalaryMinor: '2000000', allowancesMinor: '200000', grossAmountMinor: '2000000' }, ACTOR),
      AdminStaffPayrollValidationException,
    );
    // Canonical baseSalaryMinor succeeds storing base in grossAmountMinor so edit/slip never double-count allowances
    await service.createPayroll(LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12', baseSalaryMinor: '2000000', allowancesMinor: '200000', grossAmountMinor: '2200000', deductionsMinor: '100000', advanceSalaryDeductionMinor: '50000' }, ACTOR);
    assert.equal(savedGross, '2000000');
    assert.equal(savedNet, '2050000');
    assert.equal(savedCreatedBy, ACTOR.actorId);
  });

  it('defaults revision to 0 and records complete financial audit snapshots (AD-U30-B20)', async () => {
    const mapped = mapAdminPayrollRowToDomain({
      id: PAYROLL_ID, library_id: LIB_ID, branch_id: BRANCH_ID, staff_id: STAFF_ID,
      payroll_month: '2026-12', gross_amount_minor: '2200000', allowances_minor: '200000',
      deductions_minor: '100000', advance_salary_deduction_minor: '50000', net_amount_minor: '2050000',
      currency: 'INR', status: 'PENDING', payment_method: null, transaction_ref: null,
      attendance_stats: { totalWorkingDays: 26, presentDays: 25 }, disbursed_at: null,
      revision: undefined as unknown as number, created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-01T00:00:00.000Z',
    });
    assert.equal(mapped.revision, 0);

    const audits: Array<{ oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null }> = [];
    const readRepo = {
      staffBelongsToBranch: async () => true,
      hasDuplicatePayroll: async () => false,
      findPayrollForUpdate: async () => ({
        id: PAYROLL_ID, branch_id: BRANCH_ID, staff_id: STAFF_ID, status: 'PENDING',
        gross_amount_minor: '2200000', allowances_minor: '200000', deductions_minor: '100000',
        advance_salary_deduction_minor: '50000', net_amount_minor: '2050000', currency: 'INR',
        staff_bank_details: { upiId: 'staff@okaxis' },
      }),
    } as unknown as AdminStaffPayrollReadRepository;
    const writeRepo = {
      createPayroll: async (_m: EntityManager, input: Record<string, unknown>) => ({
        id: PAYROLL_ID, ...input, status: 'PENDING', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
      }),
      markDisbursed: async () => ({
        id: PAYROLL_ID, libraryId: LIB_ID, branchId: BRANCH_ID, staffId: STAFF_ID,
        netAmountMinor: '2050000', currency: 'INR', status: 'DISBURSED',
        transactionRef: 'UTR-9988', disbursedAt: '2026-12-05T10:00:00.000Z',
      }),
      writeDoubleEntryLedger: async () => 'journal-1',
      writeAuditLog: async (_m: EntityManager, e: { oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null }) => { audits.push(e); },
      writeOutboxEvent: async () => undefined,
    } as unknown as AdminStaffPayrollWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, readRepo, writeRepo);

    await service.createPayroll(LIB_ID, {
      branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12',
      grossAmountMinor: '2000000', allowancesMinor: '200000', deductionsMinor: '100000', advanceSalaryDeductionMinor: '50000',
      attendanceStats: { totalWorkingDays: 26, presentDays: 25 },
    }, ACTOR);
    await service.disbursePayroll(LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI', transactionRef: 'UTR-9988' }, BRANCH_ID, ACTOR);

    assert.equal(audits[0]?.newValue?.grossAmountMinor, '2000000');
    assert.equal(audits[0]?.newValue?.advanceSalaryDeductionMinor, '50000');
    assert.equal(audits[0]?.newValue?.staffId, STAFF_ID);
    assert.equal(audits[1]?.oldValue?.grossAmountMinor, '2200000');
    assert.equal(audits[1]?.newValue?.transactionRef, 'UTR-9988');
    assert.equal(audits[1]?.newValue?.journalId, 'journal-1');
  });

  it('filters soft-deleted rows in hasDuplicatePayroll (AD-U30-B15) and fails closed on missing/invalid actorRole (AD-U30-B25)', async () => {
    const sqls: string[] = [];
    const manager = { query: async (sql: string) => { sqls.push(sql); return []; } } as unknown as EntityManager;
    const dup = await new AdminStaffPayrollReadRepository().hasDuplicatePayroll(manager, LIB_ID, STAFF_ID, '2026-12');
    assert.equal(dup, false);
    assert.match(sqls[0] ?? '', /deleted_at IS NULL/);

    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, new AdminStaffPayrollReadRepository(), new AdminStaffPayrollWriteRepository());
    await assert.rejects(
      () => service.createPayroll(LIB_ID, {}, { actorId: ACTOR.actorId, actorRole: undefined }),
      AdminStaffPayrollUnauthorizedException,
    );
    await assert.rejects(
      () => service.createPayroll(LIB_ID, {}, { actorId: ACTOR.actorId, actorRole: 'MANAGER' }),
      AdminStaffPayrollUnauthorizedException,
    );
    const controller = new AdminStaffPayrollCommandController(service);
    assert.throws(
      () => controller.createPayroll(undefined, LIB_ID, { branchId: BRANCH_ID, staffId: STAFF_ID, payrollMonth: '2026-12', grossAmountMinor: '10000' }, { user: { sub: ACTOR.actorId } }),
      AdminStaffPayrollUnauthorizedException,
    );
    assert.throws(
      () => controller.disbursePayroll(undefined, LIB_ID, { payrollId: PAYROLL_ID, paymentMethod: 'UPI' }, { user: { sub: ACTOR.actorId, roles: ['STAFF'] } }),
      AdminStaffPayrollUnauthorizedException,
    );
  });

  it('computes read-only attendance and unpaid leave LOP summary using BigInt minor units (AD-U29-B09)', async () => {
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('admin_staff_attendance')) {
          return [{ present_days: 20, late_days: 2, absent_days: 2, half_days: 1 }];
        }
        if (sql.includes('admin_staff_leave_requests')) {
          return [{ unpaid_leave_days: 1, paid_leave_days: 2 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffPayrollReadRepository();
    const summary = await readRepo.getAttendancePayrollSummary(manager, LIB_ID, BRANCH_ID, STAFF_ID, '2026-04', 3000000n);
    assert.equal(summary.calendarDaysInMonth, 30);
    assert.equal(summary.absentDays, 2);
    assert.equal(summary.halfDays, 1);
    assert.equal(summary.unpaidLeaveDays, 1);
    assert.equal(summary.approvedPaidLeaveDays, 2);
    // (2 absent + 1 unpaid + 0.5 half) = 3.5 days out of 30 => 3,000,000 * 7 / 60 = 350,000
    assert.equal(summary.suggestedLopMinor, '350000');
  });

  it('toggles payroll strictly PENDING <-> ON_HOLD, blocks DISBURSED/no-op (409), missing (404), emits audit/outbox (AD-U30-B16)', async () => {
    const audits: Array<{ operation: string; reason: string; oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null }> = [];
    const outbox: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
    let currentRow: Record<string, unknown> | null = {
      id: PAYROLL_ID, branch_id: BRANCH_ID, staff_id: STAFF_ID, status: 'PENDING', net_amount_minor: '10000', currency: 'INR', revision: 1,
    };
    const updateCalls: Array<{ fromStatus: string; toStatus: string }> = [];
    const readRepo = { findPayrollForUpdate: async () => currentRow } as unknown as AdminStaffPayrollReadRepository;
    const writeRepo = {
      updateStatus: async (_m: EntityManager, _l: string, id: string, fromStatus: 'PENDING' | 'ON_HOLD', toStatus: 'PENDING' | 'ON_HOLD') => {
        updateCalls.push({ fromStatus, toStatus });
        return { id, libraryId: LIB_ID, branchId: BRANCH_ID, staffId: STAFF_ID, status: toStatus, revision: 2 };
      },
      writeAuditLog: async (_m: EntityManager, e: { operation: string; reason: string; oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null }) => { audits.push(e); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string; payload: Record<string, unknown> }) => { outbox.push(e); },
    } as unknown as AdminStaffPayrollWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffPayrollService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'ON_HOLD' }, BRANCH_ID), AdminStaffPayrollUnauthorizedException);
    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'DISBURSED' }, BRANCH_ID, ACTOR), AdminStaffPayrollValidationException);

    // PENDING -> ON_HOLD
    const held = await service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'ON_HOLD', reason: '  Audit hold  ' }, BRANCH_ID, ACTOR);
    assert.equal(held.statusCode, 200);
    assert.equal(held.data.status, 'ON_HOLD');
    assert.equal(held.data.revision, 2);
    assert.equal(audits[0]?.operation, 'ADMIN.STAFF_PAYROLL.UPDATED');
    assert.match(audits[0]?.reason ?? '', /Audit hold/);
    assert.equal(outbox[0]?.eventType, 'ADMIN.STAFF_PAYROLL.UPDATED');
    assert.equal(outbox[0]?.payload.previousStatus, 'PENDING');
    assert.equal(outbox[0]?.payload.status, 'ON_HOLD');

    // ON_HOLD -> PENDING
    currentRow = { ...currentRow, status: 'ON_HOLD', revision: 2 };
    const released = await service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'PENDING' }, BRANCH_ID, ACTOR);
    assert.equal(released.data.status, 'PENDING');

    // No-op same status -> 409
    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'ON_HOLD' }, BRANCH_ID, ACTOR), AdminStaffPayrollConflictException);

    // DISBURSED / PAID -> 409
    currentRow = { ...currentRow, status: 'DISBURSED' };
    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'ON_HOLD' }, BRANCH_ID, ACTOR), AdminStaffPayrollConflictException);
    currentRow = { ...currentRow, status: 'PAID' };
    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'PENDING' }, BRANCH_ID, ACTOR), AdminStaffPayrollConflictException);

    // Missing -> 404
    currentRow = null;
    await assert.rejects(() => service.updatePayrollStatus(LIB_ID, PAYROLL_ID, { status: 'ON_HOLD' }, BRANCH_ID, ACTOR), AdminStaffPayrollNotFoundException);
    assert.deepEqual(updateCalls, [{ fromStatus: 'PENDING', toStatus: 'ON_HOLD' }, { fromStatus: 'ON_HOLD', toStatus: 'PENDING' }]);
  });

  it('logs PII-free STAFF_PAYROLL_DB_ERROR and maintains BE EN/HI Devanagari locale parity', async () => {
    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) { logged.push(String(msg)); };
    try {
      const readRepo = {
        listPayrolls: async () => {
          const e = Object.assign(new Error('secret phone=9876543210 password=abc'), { code: '57014' });
          throw e;
        },
      } as unknown as AdminStaffPayrollReadRepository;
      const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
      const service = new AdminStaffPayrollService(ds, readRepo, new AdminStaffPayrollWriteRepository());
      await assert.rejects(() => service.listPayrolls(LIB_ID));
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.equal(logged[0], 'STAFF_PAYROLL_DB_ERROR code=57014 name=Error');
    assert.equal(logged[0]?.includes('9876543210'), false);

    const base = resolve(process.cwd(), 'src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-locales');
    const enErr = JSON.parse(readFileSync(resolve(base, 'en/admin-staff-payroll-errors.json'), 'utf8')) as Record<string, string>;
    const hiErr = JSON.parse(readFileSync(resolve(base, 'hi/admin-staff-payroll-errors.json'), 'utf8')) as Record<string, string>;
    const enMsg = JSON.parse(readFileSync(resolve(base, 'en/admin-staff-payroll-messages.json'), 'utf8')) as Record<string, string>;
    const hiMsg = JSON.parse(readFileSync(resolve(base, 'hi/admin-staff-payroll-messages.json'), 'utf8')) as Record<string, string>;
    assert.deepEqual(Object.keys(enErr).sort(), Object.keys(hiErr).sort());
    assert.deepEqual(Object.keys(enMsg).sort(), Object.keys(hiMsg).sort());
    assert.ok('ADMIN.STAFF_PAYROLL.FORBIDDEN' in enErr);
    assert.ok('ADMIN.STAFF_PAYROLL_STATUS_UPDATED' in enMsg);
    assert.equal(Object.values(hiErr).every((v) => /[\u0900-\u097F]/.test(v)), true);
    assert.equal(Object.values(hiMsg).every((v) => /[\u0900-\u097F]/.test(v)), true);
  });

  it('selects and maps staffPhone on payroll reads and serves tenant-scoped staff-options with baseSalaryMinor', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        if (sql.includes('s.base_salary_minor')) {
          return [{ id: STAFF_ID, branch_id: BRANCH_ID, name: 'Pooja Verma', staff_code: 'STF-02', role_label: 'Manager', base_salary_minor: '2500000', currency: 'INR', phone: '9876543210' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    await new AdminStaffPayrollReadRepository().listPayrolls(manager, LIB_ID, BRANCH_ID);
    assert.match(sqls[2] ?? '', /s\.phone AS staff_phone/);

    const mapped = mapAdminPayrollRowToDomain({
      id: PAYROLL_ID, library_id: LIB_ID, branch_id: BRANCH_ID, staff_id: STAFF_ID, staff_phone: '+919876543210',
      payroll_month: '2026-12', gross_amount_minor: '1000', allowances_minor: '0', deductions_minor: '0',
      advance_salary_deduction_minor: '0', net_amount_minor: '1000', currency: 'INR', status: 'PENDING',
      payment_method: null, transaction_ref: null, attendance_stats: null, disbursed_at: null,
      revision: 0, created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-01T00:00:00.000Z',
    });
    assert.equal(mapped.staffPhone, '+919876543210');

    const opts = await queryPayrollStaffOptions(manager, LIB_ID, BRANCH_ID);
    assert.equal(opts[0]?.baseSalaryMinor, '2500000');
    assert.equal(opts[0]?.phone, '9876543210');
    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const svc = new AdminStaffPayrollService(ds, new AdminStaffPayrollReadRepository(), new AdminStaffPayrollWriteRepository());
    const res = await svc.listStaffOptions(LIB_ID, BRANCH_ID);
    assert.equal(res.data[0]?.name, 'Pooja Verma');
    await assert.rejects(() => svc.listStaffOptions('bad-uuid'), AdminStaffPayrollValidationException);
  });
});
