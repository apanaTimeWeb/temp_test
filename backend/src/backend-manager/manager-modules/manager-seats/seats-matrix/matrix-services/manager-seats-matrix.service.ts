// RESPONSIBILITY: Service orchestrating manager seats matrix reads, allocations, and releases.
// FLOW: Controller -> Service -> Repository
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  AllocateManagerSeatDto,
  ManagerSeatsMatrixQueryDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import {
  ManagerSeatsMatrixDatabaseUnavailableException,
  ManagerSeatsMatrixTransactionFailedException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixRepository } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix.repository.js';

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
    gymId: string | undefined,
    query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getSeatMatrix(ds.manager, validGymId, query);
      return {
        success: true,
        message: 'MANAGER.SEAT_MATRIX_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async listAllocations(
    gymId: string | undefined,
    branchId?: string,
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAllocations(ds.manager, validGymId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.SEAT_ALLOCATIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsMatrixTransactionFailedException();
    }
  }

  async allocateSeat(
    gymId: string | undefined,
    dto: AllocateManagerSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.allocateSeat(em, validGymId, dto));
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

  async releaseSeat(gymId: string | undefined, seatId: string): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.releaseSeat(em, validGymId, validSeatId));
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
}
