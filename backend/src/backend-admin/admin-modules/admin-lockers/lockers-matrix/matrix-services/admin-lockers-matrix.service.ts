// RESPONSIBILITY: Service orchestrating locker matrix queries & allotments.
// FLOW: AdminLockersMatrixCommandController | AdminLockersMatrixQueryController -> AdminLockersMatrixService -> DataSource | AdminLockersMatrixRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminLockersBulkCreateDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix-bulk.dto.js';
import {
  AdminLockersCreateDto,
  AdminLockersUpdateDto,
  AdminLockersUpsertPolicyDto,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import {
  AdminLockersMatrixConflictException,
  AdminLockersMatrixDatabaseUnavailableException,
  AdminLockersMatrixNotFoundException,
  AdminLockersMatrixTransactionFailedException,
  AdminLockersMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import {
  AdminLockersMatrixBulkWriteRepository,
  type AdminLockersBulkResultDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-lockers-matrix.service implementation.
 */
@Injectable()
export class AdminLockersMatrixService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminLockersMatrixRepository,
    @Optional()
    private readonly bulkWriteRepository?: AdminLockersMatrixBulkWriteRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminLockersMatrixValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminLockersMatrixDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listLockers operation.
   * @returns Promise resolving to the operation result.
   */
  async listLockers(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({
      ...(page !== undefined ? { page } : {}),
      limit: limit ?? 50,
    });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.LOCKERS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }

  /**
   * @description Executes createLocker operation.
   * @returns Promise resolving to the operation result.
   */
  async createLocker(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminLockersMatrixValidationException('Invalid locker payload');
    const dto = plainToInstance(AdminLockersCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminLockersMatrixValidationException('Validation failed', fieldErrors);
    }
    if (dto.lockerCode.trim().length === 0) throw new AdminLockersMatrixValidationException('Locker code must not be blank');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.repository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminLockersMatrixNotFoundException();
        const created = await this.repository.createLocker(manager, validLibraryId, dto.branchId.toLowerCase(), dto.lockerCode.trim().toUpperCase());
        return { success: true, message: 'ADMIN.LOCKER_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminLockersMatrixConflictException();
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }

  async bulkCreateLockers(
    libraryId: string | undefined,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminLockersBulkResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminLockersMatrixValidationException('Invalid bulk locker payload');
    }
    const dto = plainToInstance(AdminLockersBulkCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminLockersMatrixValidationException('Validation failed', fieldErrors);
    }
    if (dto.endNumber < dto.startNumber) {
      throw new AdminLockersMatrixValidationException('End number must be greater than or equal to start number.');
    }
    const count = dto.endNumber - dto.startNumber + 1;
    if (count > 200) {
      throw new AdminLockersMatrixValidationException('Maximum 200 lockers can be generated in a single batch.');
    }
    const cleanPrefix = (dto.prefix ?? 'L-').trim().toUpperCase();
    const width = Math.max(2, dto.padWidth ?? 2);
    const codes = Array.from({ length: count }, (_, idx) => {
      const num = dto.startNumber + idx;
      const padded = num < Math.pow(10, width) ? String(num).padStart(width, '0') : String(num);
      return cleanPrefix ? `${cleanPrefix}${padded}` : padded;
    });
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.repository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminLockersMatrixNotFoundException();
        if (!this.bulkWriteRepository) throw new AdminLockersMatrixTransactionFailedException();
        const result = await this.bulkWriteRepository.bulkCreateLockers(
          manager,
          validLibraryId,
          dto.branchId.toLowerCase(),
          codes,
        );
        return { success: true, message: 'ADMIN.LOCKERS_BULK_CREATED', data: result, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }

  async updateLocker(
    libraryId: string | undefined,
    lockerId: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminLockersMatrixValidationException('Invalid locker update payload');
    const dto = plainToInstance(AdminLockersUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminLockersMatrixValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.updateLocker(
          manager,
          validLibraryId,
          validLockerId,
          {
            status: dto.status,
            allottedMemberId: dto.allottedMemberId?.toLowerCase(),
            studentName: dto.studentName?.trim(),
            smartId: dto.smartId?.trim(),
            allottedByManager: dto.allottedByManager?.trim(),
            allottedDate: dto.allottedDate?.slice(0, 10),
            expiryDate: dto.expiryDate?.slice(0, 10),
            keyNumber: dto.keyNumber?.trim(),
            seatNumber: dto.seatNumber?.trim(),
            lostKeyReported: dto.lostKeyReported,
            lostKeyFineMinor: dto.lostKeyFineMinor,
          },
          validBranchId,
        );
        if (!updated) throw new AdminLockersMatrixNotFoundException();
        return { success: true, message: 'ADMIN.LOCKER_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }

  async getPolicy(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const policy = await this.repository.getPolicy(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.LOCKER_POLICY_FETCHED', data: policy, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }

  async upsertPolicy(
    libraryId: string | undefined,
    rawInput: unknown,
    authorizedBranchId?: string,
  ): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminLockersMatrixValidationException('Invalid locker policy payload');
    const dto = plainToInstance(AdminLockersUpsertPolicyDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminLockersMatrixValidationException('Validation failed', fieldErrors);
    }
    const targetBranch = authorizedBranchId?.trim()
      ? this.assertUuid(authorizedBranchId, 'branchId')
      : (dto.branchId?.trim() ? this.assertUuid(dto.branchId, 'branchId') : null);

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (targetBranch) {
          const branchOk = await this.repository.branchExists(manager, validLibraryId, targetBranch);
          if (!branchOk) throw new AdminLockersMatrixNotFoundException();
        }
        const saved = await this.repository.upsertPolicy(manager, validLibraryId, {
          branchId: targetBranch,
          monthlyRentMinor: dto.monthlyRentMinor,
          securityDepositMinor: dto.securityDepositMinor,
          lostKeyFeeMinor: dto.lostKeyFeeMinor,
          lateFeePerDayMinor: dto.lateFeePerDayMinor,
          currency: dto.currency ?? 'INR',
        });
        return { success: true, message: 'ADMIN.LOCKER_POLICY_SAVED', data: saved, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminLockersMatrixTransactionFailedException();
    }
  }
}
