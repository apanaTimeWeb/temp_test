// RESPONSIBILITY: Service orchestrating seat matrix queries & status toggles.
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController -> AdminSeatsMatrixService -> DataSource | AdminSeatsMatrixRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminSeatsMatrixCreateSeatDto,
  AdminSeatsMatrixListQueryDto,
  AdminSeatsMatrixStatusUpdateDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import {
  AdminSeatsMatrixConflictException,
  AdminSeatsMatrixDatabaseUnavailableException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixQueryFailedException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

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
   * @description Executes getMatrix operation with bounded pagination.
   * @returns Promise resolving to the paginated seat matrix cells.
   */
  async getMatrix(
    libraryId?: string,
    branchId?: string,
    query?: AdminSeatsMatrixListQueryDto,
  ): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]>> {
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
      throw new AdminSeatsMatrixValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.getSeatMatrix(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SEAT_MATRIX_RETRIEVED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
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
      const updated = await ds.transaction(async (manager) => {
        if (dto.status === 'FREE') {
          const occupied = await this.repository.hasActiveMember(manager, validLibraryId, validSeatId);
          if (occupied) {
            throw new AdminSeatsMatrixConflictException('Seat has an active member assigned; unassign member before marking FREE');
          }
        }
        return this.repository.updateSeatStatus(manager, validLibraryId, validSeatId, dto.status, validBranchId);
      });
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

  /**
   * @description Creates a seat owned by the seats-matrix module.
   */
  async createSeat(
    libraryId: string | undefined,
    rawInput: unknown,
    authorizedBranchId?: string,
  ): Promise<ApiSuccess<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSeatsMatrixValidationException('Invalid seat payload');
    const dto = plainToInstance(AdminSeatsMatrixCreateSeatDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminSeatsMatrixValidationException('Invalid seat details');
    const targetBranchId = this.assertUuid(authorizedBranchId ?? dto.branchId, 'branchId');
    const ds = this.assertDb();
    try {
      const created = await ds.transaction((manager) =>
        this.repository.createSeat(manager, validLibraryId, targetBranchId, dto.seatCode.trim(), dto.zoneLabel?.trim() || null),
      );
      return {
        success: true,
        message: 'ADMIN.SEAT_CREATED',
        data: created,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSeatsMatrixQueryFailedException();
    }
  }
}
