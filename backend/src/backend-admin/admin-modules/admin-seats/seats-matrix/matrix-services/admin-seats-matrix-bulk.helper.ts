// RESPONSIBILITY: Orchestrates safe bulk soft-deletion of unoccupied FREE seats with validation, audit, and outbox.
// FLOW: AdminSeatsMatrixService -> executeBulkDeleteSeats -> AdminSeatsMatrixBulkWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';

import { ADMIN_SEATS_MATRIX_EVENTS } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix-events.constants.js';
import { ADMIN_SEATS_MATRIX_MESSAGES } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixBulkCreateDto, AdminSeatsMatrixBulkDeleteDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix-bulk.dto.js';
import {
  AdminSeatsMatrixConflictException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixQueryFailedException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import {
  AdminSeatsMatrixBulkWriteRepository,
  buildSeatBulkRangeCodes,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-bulk-write.repository.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';

import type { DataSource } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsMatrixBulkDeleteResultDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

export async function executeBulkCreateSeats(params: {
  ds: DataSource;
  repository: AdminSeatsMatrixRepository;
  bulkWriteRepository: AdminSeatsMatrixBulkWriteRepository | undefined;
  quotaPolicy: CoreQuotaPolicyService | undefined;
  libraryId: string;
  actorId: string;
  actorRole: string | null;
  dto: AdminSeatsMatrixBulkCreateDto;
}): Promise<ApiSuccess<{ createdIds: string[]; createdCodes: string[]; skippedCodes: string[]; totalCreated: number }>> {
  const { ds, repository, bulkWriteRepository, quotaPolicy, libraryId, actorId, actorRole, dto } = params;
  if (dto.endNumber < dto.startNumber) throw new AdminSeatsMatrixValidationException('End number must be greater than or equal to start number.');
  if (dto.endNumber - dto.startNumber + 1 > 1000) throw new AdminSeatsMatrixValidationException('Maximum 1000 seats can be generated in a single batch.');
  const codes = buildSeatBulkRangeCodes(dto.prefix, dto.startNumber, dto.endNumber, dto.padWidth);
  const branchId = dto.branchId.toLowerCase();
  const requestId = randomUUID();
  try {
    return await ds.transaction(async (manager) => {
      if (!(await repository.branchExists(manager, libraryId, branchId))) throw new AdminSeatsMatrixNotFoundException('Branch not found');
      if (!bulkWriteRepository) throw new AdminSeatsMatrixValidationException('Bulk write repository unavailable');
      const status = dto.status === 'MAINTENANCE' ? 'MAINTENANCE' : 'FREE';
      const result = await bulkWriteRepository.bulkCreateSeats(manager, libraryId, branchId, codes, dto.zoneLabel?.trim() || null, status, quotaPolicy);
      await repository.writeAuditLog(manager, { libraryId, actorId, actorRole, operation: ADMIN_SEATS_MATRIX_EVENTS.SEAT_CREATED, resourceId: branchId, resourceType: 'admin_seat_batch', requestId, oldValue: null, newValue: { totalCreated: result.totalCreated, skippedCount: result.skippedCodes.length, branchId } });
      await repository.writeOutboxEvent(manager, { eventType: ADMIN_SEATS_MATRIX_EVENTS.SEAT_CREATED, aggregateId: branchId, payload: { libraryId, branchId, totalCreated: result.totalCreated, skippedCodes: result.skippedCodes } });
      return { success: true, message: `${result.totalCreated} seat(s) generated successfully`, data: result, requestId, statusCode: HttpStatus.CREATED };
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('SEAT_BRANCH_CAP_EXCEEDED:')) {
      const [, maxCap, curCnt, addCnt] = err.message.split(':');
      throw new AdminSeatsMatrixConflictException(`Branch seat capacity (${maxCap}) exceeded: currently ${curCnt}, trying to add ${addCnt}.`);
    }
    throw err;
  }
}

export async function executeBulkDeleteSeats(params: {
  ds: DataSource;
  repository: AdminSeatsMatrixRepository;
  bulkWriteRepository: AdminSeatsMatrixBulkWriteRepository | undefined;
  libraryId: string;
  actorId: string;
  actorRole: string | null;
  dto: AdminSeatsMatrixBulkDeleteDto;
}): Promise<ApiSuccess<AdminSeatsMatrixBulkDeleteResultDomain>> {
  const { ds, repository, bulkWriteRepository, libraryId, actorId, actorRole, dto } = params;
  if (dto.endNumber < dto.startNumber) {
    throw new AdminSeatsMatrixValidationException('End number must be greater than or equal to start number.');
  }
  if (dto.endNumber - dto.startNumber + 1 > 1000) {
    throw new AdminSeatsMatrixValidationException('Maximum 1000 seats can be deleted in a single batch.');
  }
  const codes = buildSeatBulkRangeCodes(dto.prefix, dto.startNumber, dto.endNumber, dto.padWidth);
  const branchId = dto.branchId.toLowerCase();
  const requestId = randomUUID();

  return ds.transaction(async (manager) => {
    if (!(await repository.branchExists(manager, libraryId, branchId))) {
      throw new AdminSeatsMatrixNotFoundException('Branch not found');
    }
    if (!bulkWriteRepository) throw new AdminSeatsMatrixQueryFailedException();
    const result = await bulkWriteRepository.bulkDeleteSeats(manager, libraryId, branchId, codes);
    await repository.writeAuditLog(manager, {
      libraryId,
      actorId,
      actorRole,
      operation: ADMIN_SEATS_MATRIX_EVENTS.SEATS_BULK_DELETED,
      resourceType: 'admin_seat_batch',
      resourceId: branchId,
      requestId,
      oldValue: { requestedRangeCount: codes.length },
      newValue: { totalDeleted: result.totalDeleted, skippedCount: result.skippedCodes.length },
    });
    await repository.writeOutboxEvent(manager, {
      eventType: ADMIN_SEATS_MATRIX_EVENTS.SEATS_BULK_DELETED,
      aggregateId: branchId,
      payload: { libraryId, branchId, totalDeleted: result.totalDeleted, skippedCodes: result.skippedCodes },
    });
    return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.SEATS_BULK_DELETED, data: result, requestId, statusCode: HttpStatus.OK };
  });
}
