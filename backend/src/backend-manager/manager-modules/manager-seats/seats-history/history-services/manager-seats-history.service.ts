// RESPONSIBILITY: Service orchestrating branch-scoped seat allocation history reads with pagination meta.
// FLOW: ManagerSeatsHistoryQueryController -> ManagerSeatsHistoryService -> guard helper -> repository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_SEATS_HISTORY_LIMITS,
  MANAGER_SEATS_HISTORY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import { ManagerSeatsHistoryNotFoundException, ManagerSeatsHistoryValidationException } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-exceptions/manager-seats-history.exceptions.js';
import { ManagerSeatsHistoryRepository } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history.repository.js';
import {
  assertHistDb,
  assertHistUuid,
  assertValidHistDate,
  normalizeHistStatus,
  resolveHistRequestId,
  resolveScopedHistBranch,
  runHistOp,
  sanitizeHistText,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history-guard.helper.js';
import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatsHistoryQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-dto/manager-seats-history.dto.js';
import type { ManagerSeatsHistoryActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

/** manager-seats-history.service implementation. */
@Injectable()
export class ManagerSeatsHistoryService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSeatsHistoryRepository,
  ) {}

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor: ManagerSeatsHistoryActorContext = {}): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = assertHistUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedHistBranch(branchId, actor);
    const ds = assertHistDb(this.dataSource);
    return runHistOp(async () => ({ success: true, message: MANAGER_SEATS_HISTORY_MESSAGES.LISTED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, scopedBranchId), requestId: resolveHistRequestId(actor), statusCode: HttpStatus.OK }));
  }

  async listHistory(
    libraryId: string | undefined,
    query: ManagerSeatsHistoryQueryDto,
    actor: ManagerSeatsHistoryActorContext = {},
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]>> {
    const validLibraryId = assertHistUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedHistBranch(query.branchId, actor);
    const seatId = query.seatId?.trim() ? assertHistUuid(query.seatId, 'seatId') : undefined;
    const memberId = query.memberId?.trim() ? assertHistUuid(query.memberId, 'memberId') : undefined;
    const status = normalizeHistStatus(query.status);
    const search = sanitizeHistText(query.search, MANAGER_SEATS_HISTORY_LIMITS.SEARCH_MAX);
    const reason = sanitizeHistText(query.reason, MANAGER_SEATS_HISTORY_LIMITS.REASON_MAX);
    const dateFrom = assertValidHistDate(query.dateFrom, 'dateFrom');
    const dateTo = assertValidHistDate(query.dateTo, 'dateTo');
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ManagerSeatsHistoryValidationException('dateFrom cannot be after dateTo');
    }
    const ds = assertHistDb(this.dataSource);

    return runHistOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerSeatsHistoryNotFoundException('Branch not found');
      }
      const { items, total, page, limit } = await this.repository.listHistory(ds.manager, validLibraryId, {
        branchId: scopedBranchId, seatId, memberId, status, search, reason,
        dateFrom, dateTo,
        page: query.page, limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_SEATS_HISTORY_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveHistRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
