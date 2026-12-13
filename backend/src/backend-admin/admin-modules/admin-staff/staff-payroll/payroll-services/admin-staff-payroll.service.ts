// RESPONSIBILITY: Service orchestrating staff payroll calculation, slip generation, and salary disbursal.
// FLOW: AdminStaffPayrollCommandController | AdminStaffPayrollQueryController -> AdminStaffPayrollService -> DataSource | AdminStaffPayrollRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
  AdminStaffPayrollListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import {
  AdminStaffPayrollDatabaseUnavailableException,
  AdminStaffPayrollTransactionFailedException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { AdminStaffPayrollRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-staff-payroll.service implementation.
 */
@Injectable()
export class AdminStaffPayrollService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminStaffPayrollRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminStaffPayrollValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminStaffPayrollDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listPayrolls(
    libraryId?: string,
    branchId?: string,
    payrollMonth?: string,
    status?: string,
    query?: AdminStaffPayrollListQueryDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;

    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminStaffPayrollValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listPayrolls(
        ds.manager,
        validLibraryId,
        validBranchId,
        payrollMonth?.trim() || undefined,
        status?.trim() || undefined,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'ADMIN.STAFF_PAYROLL_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffPayrollTransactionFailedException();
    }
  }

  /**
   * @description Executes getSlip operation.
   * @returns Promise resolving to the operation result.
   */
  async getSlip(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const slip = await this.repository.getSlipById(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.STAFF_PAYROLL_SLIP_RETRIEVED', data: slip, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffPayrollTransactionFailedException();
    }
  }

  /**
   * @description Executes createPayroll operation.
   * @returns Promise resolving to the operation result.
   */
  async createPayroll(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffPayrollValidationException('Invalid payroll payload');
    }
    const dto = plainToInstance(AdminStaffPayrollCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffPayrollValidationException('Validation failed');

    const gross = BigInt(dto.grossAmountMinor);
    const allowances = BigInt(dto.allowancesMinor ?? '0');
    const deductions = BigInt(dto.deductionsMinor ?? '0');
    const advance = BigInt(dto.advanceSalaryDeductionMinor ?? '0');
    const net = gross + allowances - deductions - advance;
    if (net < 0n) {
      throw new AdminStaffPayrollValidationException('Net payable salary cannot be negative');
    }

    const ds = this.assertDb();
    try {
      const created = await this.repository.createPayroll(ds.manager, {
        libraryId: validLibraryId,
        branchId: dto.branchId.toLowerCase(),
        staffId: dto.staffId.toLowerCase(),
        payrollMonth: dto.payrollMonth,
        grossAmountMinor: gross.toString(),
        allowancesMinor: allowances.toString(),
        deductionsMinor: deductions.toString(),
        advanceSalaryDeductionMinor: advance.toString(),
        netAmountMinor: net.toString(),
        currency: dto.currency ?? 'INR',
        attendanceStats: dto.attendanceStats
          ? {
              ...(dto.attendanceStats.totalWorkingDays !== undefined ? { totalWorkingDays: dto.attendanceStats.totalWorkingDays } : {}),
              ...(dto.attendanceStats.presentDays !== undefined ? { presentDays: dto.attendanceStats.presentDays } : {}),
              ...(dto.attendanceStats.absentDays !== undefined ? { absentDays: dto.attendanceStats.absentDays } : {}),
              ...(dto.attendanceStats.leavesTaken !== undefined ? { leavesTaken: dto.attendanceStats.leavesTaken } : {}),
            }
          : null,
      });
      return { success: true, message: 'ADMIN.STAFF_PAYROLL_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffPayrollTransactionFailedException();
    }
  }

  /**
   * @description Executes disbursePayroll operation.
   * @returns Promise resolving to the operation result.
   */
  async disbursePayroll(libraryId: string | undefined, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffPayrollValidationException('Invalid disbursal payload');
    }
    const dto = plainToInstance(AdminStaffPayrollDisburseDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffPayrollValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const disbursed = await this.repository.disbursePayroll(
          manager,
          validLibraryId,
          dto.payrollId.toLowerCase(),
          dto.paymentMethod,
          dto.transactionRef?.trim() ?? null,
          validBranchId,
        );
        return { success: true, message: 'ADMIN.STAFF_PAYROLL_DISBURSED', data: disbursed, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffPayrollTransactionFailedException();
    }
  }
}
