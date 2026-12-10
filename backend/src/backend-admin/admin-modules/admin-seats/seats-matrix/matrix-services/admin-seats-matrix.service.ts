// RESPONSIBILITY: Service orchestrating seat matrix queries & status toggles.
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController -> AdminSeatsMatrixService -> DataSource | AdminSeatsMatrixRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { AdminSeatsMatrixStatusUpdateDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import {
  AdminSeatsMatrixDatabaseUnavailableException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixQueryFailedException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsMatrixCellDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-seats-matrix.service implementation.
 */
@Injectable()
export class AdminSeatsMatrixService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminSeatsMatrixRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminSeatsMatrixValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSeatsMatrixDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes getMatrix operation.
   * @returns Promise resolving to the operation result.
   */
  async getMatrix(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const cells = await this.repository.getSeatMatrix(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.SEAT_MATRIX_RETRIEVED', data: cells, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSeatsMatrixQueryFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    seatId: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSeatsMatrixValidationException('Invalid status payload');
    const dto = plainToInstance(AdminSeatsMatrixStatusUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminSeatsMatrixValidationException('Invalid status');

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateSeatStatus(ds.manager, validLibraryId, validSeatId, dto.status, validBranchId);
      if (!updated) throw new AdminSeatsMatrixNotFoundException();
      return {
        success: true,
        message: 'ADMIN.SEAT_MATRIX_STATUS_UPDATED',
        data: { id: validSeatId, status: dto.status },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSeatsMatrixQueryFailedException();
    }
  }
}
