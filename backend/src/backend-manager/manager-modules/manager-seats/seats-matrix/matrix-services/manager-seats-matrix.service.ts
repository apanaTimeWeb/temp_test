// RESPONSIBILITY: Service orchestrating manager seats matrix reads, allocations, swaps, and releases.
// FLOW: controllers -> ManagerSeatsMatrixService -> guard helper | ManagerSeatsMatrixRepository

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';
import { ManagerSeatsMatrixRepository } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix.repository.js';
import {
  assertMatDb,
  assertMatUuid,
  resolveMatRequestId,
  resolveScopedMatBranch,
  runMatOp,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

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
import type {
  ManagerSeatsMatrixActorContext,
  SeatMatrixCandidateRow,
  SeatMatrixHistoryItem,
  SeatMatrixShiftRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

/** Orchestrates tenant- and branch-scoped seats matrix operations. */
@Injectable()
export class ManagerSeatsMatrixService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSeatsMatrixRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  async getSeatMatrix(
    libraryId: string | undefined,
    query: ManagerSeatsMatrixQueryDto,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const branchId = resolveScopedMatBranch(query.branchId, actor);
    const shiftId = query.shiftId?.trim() ? assertMatUuid(query.shiftId, 'shiftId') : undefined;
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const { items, total, page, limit } = await this.repository.getSeatMatrix(ds.manager, validLibraryId, {
        ...query,
        ...(branchId ? { branchId } : {}),
        ...(shiftId ? { shiftId } : {}),
      });
      return {
        success: true,
        message: 'MANAGER.SEATS_MATRIX.LOADED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveMatRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listAllocations(
    libraryId: string | undefined,
    query: ManagerSeatsMatrixQueryDto = {},
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const branchId = resolveScopedMatBranch(query.branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const { items, total, page, limit } = await this.repository.listAllocations(ds.manager, validLibraryId, {
        ...query,
        ...(branchId ? { branchId } : {}),
      });
      return {
        success: true,
        message: 'MANAGER.SEATS_MATRIX.ALLOCATIONS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveMatRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listCandidates(
    libraryId?: string,
    branchId?: string,
    actor: ManagerSeatsMatrixActorContext = {},
    query: ManagerSeatsMatrixQueryDto = {},
  ): Promise<ApiSuccess<SeatMatrixCandidateRow[]>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedMatBranch(branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const { items, total, page, limit } = await this.repository.listCandidatesPaged(
        ds.manager, validLibraryId, scopedBranchId, query,
      );
      return {
        success: true,
        message: 'MANAGER.SEATS_MATRIX.CANDIDATES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveMatRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listBranchShifts(
    libraryId?: string,
    branchId?: string,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<SeatMatrixShiftRow[]>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedMatBranch(branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await this.repository.listBranchShifts(ds.manager, validLibraryId, scopedBranchId);
      return {
        success: true,
        message: 'MANAGER.SEATS_MATRIX.SHIFTS_LISTED',
        data,
        requestId: resolveMatRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listSeatHistory(
    libraryId: string | undefined,
    seatId: string,
    branchId?: string,
    actor: ManagerSeatsMatrixActorContext = {},
    query: ManagerSeatsMatrixQueryDto = {},
  ): Promise<ApiSuccess<SeatMatrixHistoryItem[]>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const validSeatId = assertMatUuid(seatId, 'seatId');
    const scopedBranchId = resolveScopedMatBranch(branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const { items, total, page, limit } = await this.repository.listSeatHistoryPaged(
        ds.manager, validLibraryId, validSeatId, scopedBranchId, query,
      );
      return {
        success: true,
        message: 'MANAGER.SEATS_MATRIX.HISTORY_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveMatRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async createSeat(
    libraryId: string | undefined,
    dto: CreateManagerMatrixSeatDto,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedMatBranch(dto.branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await ds.transaction(async (em) => {
        await this.quotaPolicy.assertCanCreate({ executor: em, libraryId: validLibraryId, resource: 'SEATS', delta: 1 });
        return this.repository.createSeat(em, validLibraryId, dto, scopedBranchId, actor);
      });
      return { success: true, message: 'MANAGER.SEATS_MATRIX.CREATED', data, requestId: resolveMatRequestId(actor), statusCode: HttpStatus.CREATED };
    });
  }

  async allocateSeat(
    libraryId: string | undefined,
    dto: AllocateManagerSeatDto,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const validSeatId = assertMatUuid(dto.seatId, 'seatId');
    const validMemberId = assertMatUuid(dto.memberId, 'memberId');
    const scopedBranchId = resolveScopedMatBranch(dto.branchId, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await ds.transaction((em) =>
        this.repository.allocateSeat(em, validLibraryId, { ...dto, seatId: validSeatId, memberId: validMemberId }, scopedBranchId, actor),
      );
      return { success: true, message: 'MANAGER.SEATS_MATRIX.ALLOCATED', data, requestId: resolveMatRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async swapSeats(
    libraryId: string | undefined,
    dto: SwapManagerMatrixSeatsDto,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const sourceSeatId = assertMatUuid(dto.sourceSeatId, 'sourceSeatId');
    const targetSeatId = assertMatUuid(dto.targetSeatId, 'targetSeatId');
    const scopedBranchId = resolveScopedMatBranch(undefined, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await ds.transaction((em) =>
        this.repository.swapSeats(em, validLibraryId, { ...dto, sourceSeatId, targetSeatId }, scopedBranchId, actor),
      );
      return { success: true, message: 'MANAGER.SEATS_MATRIX.SWAPPED', data, requestId: resolveMatRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async updateSeat(
    libraryId: string | undefined,
    seatId: string,
    dto: UpdateManagerMatrixSeatDto,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const validSeatId = assertMatUuid(seatId, 'seatId');
    const scopedBranchId = resolveScopedMatBranch(undefined, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await ds.transaction((em) => this.repository.updateSeat(em, validLibraryId, validSeatId, dto, scopedBranchId, actor));
      return { success: true, message: 'MANAGER.SEATS_MATRIX.UPDATED', data, requestId: resolveMatRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async releaseSeat(
    libraryId: string | undefined,
    seatId: string,
    actor: ManagerSeatsMatrixActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    const validLibraryId = assertMatUuid(libraryId, 'libraryId');
    const validSeatId = assertMatUuid(seatId, 'seatId');
    const scopedBranchId = resolveScopedMatBranch(undefined, actor);
    const ds = assertMatDb(this.dataSource);
    return runMatOp(async () => {
      const data = await ds.transaction((em) => this.repository.releaseSeat(em, validLibraryId, validSeatId, scopedBranchId, actor));
      return { success: true, message: 'MANAGER.SEATS_MATRIX.RELEASED', data, requestId: resolveMatRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
