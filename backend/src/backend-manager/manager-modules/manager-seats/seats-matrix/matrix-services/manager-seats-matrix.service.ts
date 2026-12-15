// RESPONSIBILITY: Service orchestrating manager seats matrix reads, allocations, and releases.
// FLOW: ManagerSeatsMatrixCommandController | ManagerSeatsMatrixQueryController -> ManagerSeatsMatrixService -> DataSource | ManagerSeatsMatrixRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerSeatsMatrixDatabaseUnavailableException,
  ManagerSeatsMatrixTransactionFailedException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixRepository } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  AllocateManagerSeatDto,
  CreateManagerMatrixSeatDto,
  ManagerSeatsMatrixQueryDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-seats-matrix.service implementation.
 */
@Injectable()
export class ManagerSeatsMatrixService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSeatsMatrixRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerSeatsMatrixValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerSeatsMatrixDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getSeatMatrix(
    libraryId: string | undefined,
    query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.getSeatMatrix(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.SEAT_MATRIX_LOADED',
        data: items,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async listAllocations(
    libraryId: string | undefined,
    query: ManagerSeatsMatrixQueryDto = {},
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listAllocations(ds.manager, validLibraryId, {
        ...query,
        ...(validBranchId ? { branchId: validBranchId } : {}),
      });
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.SEAT_ALLOCATIONS_LISTED',
        data: items,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async allocateSeat(
    libraryId: string | undefined,
    dto: AllocateManagerSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.allocateSeat(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.SEAT_ALLOCATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  /**
   * @description Executes releaseSeat operation.
   * @returns Promise resolving to the operation result.
   */
  async releaseSeat(libraryId: string | undefined, seatId: string): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.releaseSeat(em, validLibraryId, validSeatId));
      return {
        success: true,
        message: 'MANAGER.SEAT_RELEASED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async listCandidates(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listCandidates(ds.manager, validLibraryId, validBranchId);
      return { success: true as const, message: 'MANAGER.SEAT_MATRIX_CANDIDATES_LISTED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async createSeat(
    libraryId: string | undefined,
    dto: CreateManagerMatrixSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const data = await ds.transaction((em) => this.repository.createSeat(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.SEAT_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async updateSeat(
    libraryId: string | undefined,
    seatId: string,
    dto: UpdateManagerMatrixSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const ds = this.assertDb();
    try {
      const data = await ds.transaction((em) => this.repository.updateSeat(em, validLibraryId, validSeatId, dto));
      return {
        success: true,
        message: 'MANAGER.SEAT_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async swapSeats(
    libraryId: string | undefined,
    dto: SwapManagerMatrixSeatsDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const data = await ds.transaction((em) => this.repository.swapSeats(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.SEATS_SWAPPED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }
}
