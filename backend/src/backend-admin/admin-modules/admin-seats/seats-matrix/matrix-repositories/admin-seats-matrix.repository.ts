// RESPONSIBILITY: Thin repository facade delegating seat matrix SQL to read/write/allocation modules (Rule 7, Rule 75).
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixRepository -> read/write/allocation repositories

import { Injectable } from '@nestjs/common';

import {
  checkMatrixBranchExists,
  checkMatrixSeatActiveMember,
  checkMatrixShiftExists,
  lockMatrixSeatForUpdate,
  queryMatrixOptions,
  querySeatMatrix,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-read.repository.js';
import {
  insertMatrixAuditLog,
  insertMatrixOutboxEvent,
  insertMatrixSeatRecord,
  updateMatrixSeatShiftRecord,
  updateMatrixSeatStatus,
  vacateMatrixSeatRecord,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-write.repository.js';
import { allocateMatrixSeatRecord } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-allocation.repository.js';

import type { EntityManager } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import type {
  AdminSeatsMatrixCellDomain,
  AdminSeatsMatrixOptionsDomain,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';
import type {
  MatrixAllocateInput,
  MatrixAuditLogInput,
  MatrixOutboxEventInput,
  MatrixSeatLockRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

@Injectable()
export class AdminSeatsMatrixRepository {
  /** Loads paginated real-time seat occupancy matrix for a library/branch. */
  getSeatMatrix(manager: EntityManager, libraryId: string, branchId?: string, limit = 100, offset = 0): Promise<{ items: AdminSeatsMatrixCellDomain[]; total: number }> {
    return querySeatMatrix(manager, libraryId, branchId, limit, offset);
  }
  /** Loads shifts, plans, and free lockers in parallel for allocation modals. */
  getMatrixOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminSeatsMatrixOptionsDomain> {
    return queryMatrixOptions(manager, libraryId, branchId);
  }
  /** Locks an active seat row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<MatrixSeatLockRow | null> {
    return lockMatrixSeatForUpdate(manager, libraryId, seatId, branchId);
  }
  /** Checks whether a seat currently has an active member assigned. */
  hasActiveMember(manager: EntityManager, libraryId: string, seatId: string): Promise<boolean> {
    return checkMatrixSeatActiveMember(manager, libraryId, seatId);
  }
  /** Checks whether branch belongs to tenant library. */
  branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkMatrixBranchExists(manager, libraryId, branchId);
  }
  /** Checks whether shift belongs to tenant library and branch. */
  shiftExists(manager: EntityManager, libraryId: string, branchId: string, shiftId: string): Promise<boolean> {
    return checkMatrixShiftExists(manager, libraryId, branchId, shiftId);
  }
  /** Updates seat hardware status with explicit enum cast. */
  updateSeatStatus(manager: EntityManager, libraryId: string, seatId: string, status: string, branchId?: string): Promise<boolean> {
    return updateMatrixSeatStatus(manager, libraryId, seatId, status, branchId);
  }
  /** Allocates a locked free seat to a member with atomic FREE locker claim. */
  allocateSeat(manager: EntityManager, libraryId: string, seat: MatrixSeatLockRow, input: MatrixAllocateInput, quotaPolicy?: CoreQuotaPolicyService): Promise<{ id: string; status: string; memberId: string }> {
    return allocateMatrixSeatRecord(manager, libraryId, seat, input, quotaPolicy);
  }
  /** Releases seat from active member assignment and marks hardware FREE. */
  vacateSeat(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
    return vacateMatrixSeatRecord(manager, libraryId, seatId, branchId);
  }
  /** Updates assigned shift for seat and active occupant. */
  updateSeatShift(manager: EntityManager, libraryId: string, seatId: string, seatBranchId: string, shiftName: string, shiftId?: string): Promise<{ id: string; shiftId: string | null; shiftName: string }> {
    return updateMatrixSeatShiftRecord(manager, libraryId, seatId, seatBranchId, shiftName, shiftId);
  }
  /** Creates a seat directly from the seat matrix view. */
  createSeat(manager: EntityManager, libraryId: string, branchId: string, seatCode: string, zoneLabel: string | null, status = 'FREE'): Promise<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }> {
    return insertMatrixSeatRecord(manager, libraryId, branchId, seatCode, zoneLabel, status);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: MatrixAuditLogInput): Promise<void> {
    return insertMatrixAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: MatrixOutboxEventInput): Promise<void> {
    return insertMatrixOutboxEvent(manager, input);
  }
}
