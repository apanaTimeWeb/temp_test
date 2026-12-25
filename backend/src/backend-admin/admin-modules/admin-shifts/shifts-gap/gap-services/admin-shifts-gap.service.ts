// RESPONSIBILITY: Service orchestrating shift gap analytics.
// FLOW: AdminShiftsGapQueryController -> AdminShiftsGapService -> DataSource | AdminShiftsGapReadRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ADMIN_SHIFTS_GAP_MESSAGES,
  ADMIN_SHIFTS_GAP_UUID_RE,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';
import { AdminShiftsGapListQueryDto } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-dto/admin-shifts-gap.dto.js';
import {
  AdminShiftsGapDatabaseUnavailableException,
  AdminShiftsGapQueryFailedException,
  AdminShiftsGapValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-exceptions/admin-shifts-gap.exceptions.js';
import { extractShiftGapPgErrorCode } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap.mapper.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';

@Injectable()
export class AdminShiftsGapService {
  private readonly logger = new Logger(AdminShiftsGapService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminShiftsGapReadRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string, message: string): string {
    const trimmed = value?.trim().toLowerCase();
    if (!trimmed || !ADMIN_SHIFTS_GAP_UUID_RE.test(trimmed)) {
      throw new AdminShiftsGapValidationException(message, { [field]: [message] });
    }
    return trimmed;
  }

  /** Computes shift capacity vs active enrolled member gaps with bounded pagination. */
  async getShiftGaps(
    libraryId?: string,
    branchId?: string,
    query?: AdminShiftsGapListQueryDto,
  ): Promise<ApiSuccess<AdminShiftsGapItemDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId', 'Valid x-library-id UUID header is required');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId', 'Valid branchId UUID is required') : undefined;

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
        message: ADMIN_SHIFTS_GAP_MESSAGES.RETRIEVED,
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const code = extractShiftGapPgErrorCode(err);
      if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') {
        throw new AdminShiftsGapValidationException('Invalid database input or constraint violation');
      }
      this.logger.error(`Shift gap query failed (pgCode=${code ?? 'unknown'})`, err instanceof Error ? err.stack : undefined);
      throw new AdminShiftsGapQueryFailedException();
    }
  }
}
