// RESPONSIBILITY: Service orchestrating shift gap analytics.
// FLOW: AdminShiftsGapQueryController -> AdminShiftsGapService -> DataSource | AdminShiftsGapReadRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  AdminShiftsGapDatabaseUnavailableException,
  AdminShiftsGapQueryFailedException,
  AdminShiftsGapValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-exceptions/admin-shifts-gap.exceptions.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';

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
   * @description Executes getShiftGaps operation.
   * @returns Promise resolving to the operation result.
   */
  async getShiftGaps(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminShiftsGapItemDomain[]>> {
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (!validLibraryId || !UUID_RE.test(validLibraryId)) {
      throw new AdminShiftsGapValidationException('Valid x-library-id UUID header is required');
    }
    const validBranchId = branchId?.trim() ? branchId.trim().toLowerCase() : undefined;
    if (validBranchId && !UUID_RE.test(validBranchId)) {
      throw new AdminShiftsGapValidationException('Valid branchId UUID is required');
    }
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminShiftsGapDatabaseUnavailableException();
    }

    try {
      const items = await this.readRepository.computeShiftGaps(this.dataSource.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.SHIFTS_GAP_RETRIEVED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminShiftsGapQueryFailedException();
    }
  }
}
