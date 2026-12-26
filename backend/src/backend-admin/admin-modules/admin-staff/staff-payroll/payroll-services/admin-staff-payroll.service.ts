// RESPONSIBILITY: Service orchestrating staff payroll calculation (BigInt), slip retrieval, and atomic disbursal with ledger, audit & outbox.
// FLOW: controllers -> AdminStaffPayrollService -> read/write repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
  ADMIN_STAFF_PAYROLL_EVENTS,
  ADMIN_STAFF_PAYROLL_MESSAGES,
  ADMIN_STAFF_PAYROLL_UUID_RE,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
  AdminStaffPayrollListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import { AdminStaffPayrollUpdateStatusDto } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll-status.dto.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollDatabaseUnavailableException,
  AdminStaffPayrollForbiddenException,
  AdminStaffPayrollNotFoundException,
  AdminStaffPayrollTransactionFailedException,
  AdminStaffPayrollUnauthorizedException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { extractPayrollPgErrorCode } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';
import { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import { executePayrollStatusToggle } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll-status.helper.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffPayrollAttendanceSummary,
  AdminStaffPayrollDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import type {
  AdminStaffPayrollActor,
  PayrollMutationRecordParams,
  VerifiedStaffPayrollActor,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-types/admin-staff-payroll.types.js';

@Injectable()
export class AdminStaffPayrollService {
  private readonly logger = new Logger(AdminStaffPayrollService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminStaffPayrollReadRepository,
    private readonly writeRepository: AdminStaffPayrollWriteRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_STAFF_PAYROLL_UUID_RE.test(t)) throw new AdminStaffPayrollValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    return t;
  }

  private assertActor(actor?: AdminStaffPayrollActor): VerifiedStaffPayrollActor {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_STAFF_PAYROLL_UUID_RE.test(actorId)) throw new AdminStaffPayrollUnauthorizedException();
    const actorRole = actor?.actorRole?.trim().toUpperCase();
    if (!actorRole || (actorRole !== 'ADMIN' && actorRole !== 'LIBRARY_OWNER')) {
      throw new AdminStaffPayrollUnauthorizedException('Valid authenticated actor role is required');
    }
    return { actorId, actorRole };
  }

  private assertDb(): DataSource {
    if (!this.dataSource?.isInitialized) throw new AdminStaffPayrollDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPayrollPgErrorCode(err);
    const name = err instanceof Error ? err.name : typeof err;
    this.logger.error(`STAFF_PAYROLL_DB_ERROR code=${code ?? 'none'} name=${name}`);
    if (code === '23505') throw new AdminStaffPayrollConflictException('Payroll already exists for this staff member and month');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminStaffPayrollValidationException('Invalid database input or constraint violation');
    throw new AdminStaffPayrollTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminStaffPayrollValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminStaffPayrollValidationException('Validation failed', validationErrors);
  }

  private async runTx<T>(fn: (manager: EntityManager) => Promise<T>): Promise<T> {
    try { return await this.assertDb().transaction(fn); } catch (err) { this.mapPgError(err); }
  }

  private async recordMutation(manager: EntityManager, p: PayrollMutationRecordParams): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole, operation: p.eventType,
      resourceId: p.resourceId, requestId: p.requestId, reason: p.reason,
      oldValue: p.oldValue ?? null, newValue: p.newValue ?? null,
    });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists paginated monthly staff payroll entries. */
  async listPayrolls(libraryId?: string, branchId?: string, payrollMonth?: string, status?: string, query?: AdminStaffPayrollListQueryDto): Promise<ApiSuccess<AdminStaffPayrollDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    let page = 1; let limit = 100; let offset = 0;
    try { ({ page, limit, offset } = parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) })); }
    catch { throw new AdminStaffPayrollValidationException('Invalid pagination parameters'); }
    try {
      const { items, total, activeStaffCount } = await this.readRepository.listPayrolls(
        this.assertDb().manager, validLibraryId, validBranchId, payrollMonth?.trim() || undefined, status?.trim() || undefined, limit, offset, query?.search?.trim() || undefined,
      );
      return { success: true, message: ADMIN_STAFF_PAYROLL_MESSAGES.LISTED, data: items, meta: { ...buildPaginationMeta(total, page, limit), ...(typeof activeStaffCount === 'number' ? { activeStaffCount } : {}) }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  private async loadAttendanceSummary(
    manager: EntityManager, libraryId: string, branchId: string, staffId: string, payrollMonth: string, grossMinor: string,
  ): Promise<AdminStaffPayrollAttendanceSummary | null> {
    if (typeof this.readRepository.getAttendancePayrollSummary !== 'function') return null;
    return this.readRepository.getAttendancePayrollSummary(manager, libraryId, branchId, staffId, payrollMonth, BigInt(grossMinor || '0'));
  }

  /** Retrieves a single salary slip scoped to library and optional branch. */
  async getSlip(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const mgr = this.assertDb().manager;
      const slip = await this.readRepository.getSlipById(mgr, validLibraryId, validId, validBranchId);
      const attendanceSummary = await this.loadAttendanceSummary(mgr, validLibraryId, slip.branchId, slip.staffId, slip.payrollMonth, slip.grossAmountMinor);
      const data = attendanceSummary ? { ...slip, attendanceSummary } : slip;
      return { success: true, message: ADMIN_STAFF_PAYROLL_MESSAGES.SLIP_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a monthly payroll entry using BigInt minor units atomically with audit log and outbox event. */
  async createPayroll(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffPayrollActor): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminStaffPayrollCreateDto, rawInput, 'Invalid payroll payload');
    const allowances = BigInt(dto.allowancesMinor ?? '0');
    const deductions = BigInt(dto.deductionsMinor ?? '0');
    const advance = BigInt(dto.advanceSalaryDeductionMinor ?? '0');
    let storedGross: bigint;
    let net: bigint;
    if (dto.baseSalaryMinor !== undefined) {
      const base = BigInt(dto.baseSalaryMinor);
      storedGross = base + allowances;
      if (BigInt(dto.grossAmountMinor) !== storedGross) {
        throw new AdminStaffPayrollValidationException('grossAmountMinor must equal baseSalaryMinor + allowancesMinor when baseSalaryMinor is supplied', {
          grossAmountMinor: ['grossAmountMinor must equal baseSalaryMinor + allowancesMinor'],
        });
      }
      net = storedGross - deductions - advance;
    } else {
      storedGross = BigInt(dto.grossAmountMinor);
      net = storedGross + allowances - deductions - advance;
    }
    if (net < 0n) throw new AdminStaffPayrollValidationException('Net payable salary cannot be negative', { netAmountMinor: ['netAmountMinor cannot be negative'] });

    const attendanceStats = dto.attendanceStats
      ? {
          ...(dto.attendanceStats.totalWorkingDays !== undefined ? { totalWorkingDays: dto.attendanceStats.totalWorkingDays } : {}),
          ...(dto.attendanceStats.presentDays !== undefined ? { presentDays: dto.attendanceStats.presentDays } : {}),
          ...(dto.attendanceStats.absentDays !== undefined ? { absentDays: dto.attendanceStats.absentDays } : {}),
          ...(dto.attendanceStats.leavesTaken !== undefined ? { leavesTaken: dto.attendanceStats.leavesTaken } : {}),
        }
      : null;

    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const [branchId, staffId] = [dto.branchId.toLowerCase(), dto.staffId.toLowerCase()];
      if (!(await this.readRepository.staffBelongsToBranch(manager, validLibraryId, branchId, staffId))) {
        throw new AdminStaffPayrollValidationException('Referenced staffId does not belong to branchId/libraryId');
      }
      if (await this.readRepository.hasDuplicatePayroll(manager, validLibraryId, staffId, dto.payrollMonth)) {
        throw new AdminStaffPayrollConflictException('Payroll already exists for this staff member and month');
      }
      const attendanceSummary = await this.loadAttendanceSummary(manager, validLibraryId, branchId, staffId, dto.payrollMonth, storedGross.toString());
      const created = await this.writeRepository.createPayroll(manager, {
        libraryId: validLibraryId, branchId, staffId, payrollMonth: dto.payrollMonth,
        grossAmountMinor: storedGross.toString(), allowancesMinor: allowances.toString(),
        deductionsMinor: deductions.toString(), advanceSalaryDeductionMinor: advance.toString(),
        netAmountMinor: net.toString(), currency: dto.currency ?? ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
        createdBy: verifiedActor.actorId, attendanceStats,
      });
      const responseData = attendanceSummary ? { ...created, attendanceSummary } : created;
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_PAYROLL_EVENTS.CREATED,
        resourceId: created.id, requestId,
        reason: `Created payroll ${created.payrollMonth} for staff ${created.staffId} (net=${created.netAmountMinor} ${created.currency})`,
        newValue: {
          branchId: created.branchId, staffId: created.staffId, payrollMonth: created.payrollMonth,
          grossAmountMinor: created.grossAmountMinor, allowancesMinor: created.allowancesMinor,
          deductionsMinor: created.deductionsMinor, advanceSalaryDeductionMinor: created.advanceSalaryDeductionMinor,
          netAmountMinor: created.netAmountMinor, currency: created.currency, status: created.status,
          attendanceStats: created.attendanceStats ?? attendanceStats,
          ...(attendanceSummary ? { attendanceSummary } : {}),
        },
        payload: { libraryId: validLibraryId, branchId, staffId, payrollId: created.id, netAmountMinor: created.netAmountMinor, currency: created.currency, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_PAYROLL_MESSAGES.CREATED, data: responseData, requestId, statusCode: HttpStatus.CREATED };
    });
  }

  /** Disburses a PENDING payroll entry under FOR UPDATE lock with balanced double-entry ledger, audit log & outbox event. */
  async disbursePayroll(
    libraryId: string | undefined,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminStaffPayrollActor,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffPayrollDisburseDto, rawInput, 'Invalid disbursal payload');
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const payrollId = dto.payrollId.toLowerCase();
      const existing = await this.readRepository.findPayrollForUpdate(manager, validLibraryId, payrollId, validBranchId);
      if (!existing) throw new AdminStaffPayrollNotFoundException();
      if (existing.status !== 'PENDING') throw new AdminStaffPayrollConflictException(`Payroll status is ${existing.status} and cannot be disbursed`);
      if (existing.staff_master_user_id && existing.staff_master_user_id.toLowerCase() === verifiedActor.actorId) {
        throw new AdminStaffPayrollForbiddenException('Self-disbursal of your own payroll is forbidden');
      }
      if (
        existing.created_by &&
        existing.created_by.toLowerCase() === verifiedActor.actorId &&
        verifiedActor.actorRole.toUpperCase() !== 'LIBRARY_OWNER'
      ) {
        throw new AdminStaffPayrollForbiddenException('Maker-checker violation: payroll creator cannot disburse it without a distinct approver or LIBRARY_OWNER');
      }
      const disbursed = await this.writeRepository.markDisbursed(manager, validLibraryId, payrollId, dto.paymentMethod, dto.transactionRef?.trim() ?? null, validBranchId);
      if (!disbursed) throw new AdminStaffPayrollConflictException('Payroll has already been disbursed');
      const journalId = await this.writeRepository.writeDoubleEntryLedger(
        manager, validLibraryId, BigInt(existing.net_amount_minor ?? '0'),
        existing.currency || ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY, dto.paymentMethod,
        { branchId: existing.branch_id ?? null, sourceId: existing.id, entryDate: null },
      );
      const noteText = dto.notes?.trim() || null;
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_PAYROLL_EVENTS.DISBURSED,
        resourceId: disbursed.id, requestId, reason: `Disbursed payroll ${disbursed.id} via ${dto.paymentMethod}${noteText ? ` — ${noteText}` : ''}`,
        oldValue: {
          status: existing.status, branchId: existing.branch_id, staffId: existing.staff_id ?? disbursed.staffId,
          grossAmountMinor: existing.gross_amount_minor ?? null, allowancesMinor: existing.allowances_minor ?? null,
          deductionsMinor: existing.deductions_minor ?? null, advanceSalaryDeductionMinor: existing.advance_salary_deduction_minor ?? null,
          netAmountMinor: existing.net_amount_minor, currency: existing.currency,
        },
        newValue: {
          status: disbursed.status, branchId: disbursed.branchId, staffId: disbursed.staffId,
          paymentMethod: dto.paymentMethod, transactionRef: disbursed.transactionRef ?? (dto.transactionRef?.trim() || null),
          disbursedAt: disbursed.disbursedAt ?? null, netAmountMinor: disbursed.netAmountMinor,
          currency: disbursed.currency, journalId, ...(noteText ? { notes: noteText } : {}),
        },
        payload: { libraryId: validLibraryId, branchId: disbursed.branchId, payrollId: disbursed.id, netAmountMinor: disbursed.netAmountMinor, currency: disbursed.currency, paymentMethod: dto.paymentMethod, transactionRef: disbursed.transactionRef ?? null, journalId, actorId: verifiedActor.actorId, requestId, ...(noteText ? { notes: noteText } : {}) },
      });
      return { success: true, message: ADMIN_STAFF_PAYROLL_MESSAGES.DISBURSED, data: disbursed, requestId, statusCode: HttpStatus.OK };
    });
  }

  /** Transitions a payroll entry strictly between PENDING and ON_HOLD under FOR UPDATE lock (AD-U30-B16). */
  async updatePayrollStatus(
    libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffPayrollActor,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const [verifiedActor, validLibraryId, validId] = [this.assertActor(actor), this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffPayrollUpdateStatusDto, rawInput, 'Invalid status update payload');
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const updated = await executePayrollStatusToggle({
        manager, libraryId: validLibraryId, payrollId: validId, targetStatus: dto.status, reason: dto.reason?.trim() || null,
        branchId: validBranchId, actor: verifiedActor, requestId, readRepository: this.readRepository, writeRepository: this.writeRepository,
        recordMutation: (m, p) => this.recordMutation(m, p),
      });
      return { success: true, message: ADMIN_STAFF_PAYROLL_MESSAGES.STATUS_UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    });
  }
}
