// RESPONSIBILITY: Service orchestrating shift gap analytics.
// FLOW: AdminShiftsGapQueryController -> AdminShiftsGapService -> DataSource | AdminShiftsGapReadRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { AdminShiftsGapListQueryDto } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-dto/admin-shifts-gap.dto.js';
import {
  AdminShiftsGapDatabaseUnavailableException,
  AdminShiftsGapQueryFailedException,
  AdminShiftsGapValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-exceptions/admin-shifts-gap.exceptions.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-shifts-gap.service implementation.
 */
@Injectable()
export class AdminShiftsGapService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminShiftsGapReadRepository,
  ) {}

  /**
   * @description Executes getShiftGaps operation with bounded pagination.
   * @returns Promise resolving to the paginated shift gap analytics.
   */
  async getShiftGaps(
    libraryId?: string,
    branchId?: string,
    query?: AdminShiftsGapListQueryDto,
  ): Promise<ApiSuccess<AdminShiftsGapItemDomain[]>> {
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (!validLibraryId || !UUID_RE.test(validLibraryId)) {
      throw new AdminShiftsGapValidationException('Valid x-library-id UUID header is required');
    }
    const validBranchId = branchId?.trim() ? branchId.trim().toLowerCase() : undefined;
    if (validBranchId && !UUID_RE.test(validBranchId)) {
      throw new AdminShiftsGapValidationException('Valid branchId UUID is required');
    }

    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminShiftsGapValidationException('Invalid pagination parameters');
    }

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminShiftsGapDatabaseUnavailableException();
    }

    try {
      const { items, total } = await this.readRepository.computeShiftGaps(
        this.dataSource.manager,
        validLibraryId,
        validBranchId,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'ADMIN.SHIFTS_GAP_RETRIEVED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminShiftsGapQueryFailedException();
    }
  }
}
