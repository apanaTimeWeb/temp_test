// RESPONSIBILITY: Concern-split transactional write repository toggling physical admin_seats maintenance status ONLY (NEVER disables admin_shifts).
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapReportRepository -> PostgreSQL (admin_seats)

import { Injectable } from '@nestjs/common';

import {
  ManagerAccountingSeatGapConflictException,
  ManagerAccountingSeatGapNotFoundException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';
import { resolveSeatGapBusinessDate } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatGapStatusUpdateOutcome } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

function extractReturning<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

/**
 * [Scope: TENANT_DB] Transactional status toggle strictly scoped to physical admin_seats (MGR-28.2 safety fix).
 */
@Injectable()
export class ManagerAccountingSeatGapReportRepository {
  /**
   * Toggles vacant/maintenance status strictly on physical admin_seats; NEVER disables branch-wide admin_shifts.
   * Blocks overriding OCCUPIED, EXPIRING, or BROKEN seats with 409 Conflict.
   */
  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: 'vacant' | 'maintenance',
    branchId?: string,
  ): Promise<ManagerSeatGapStatusUpdateOutcome> {
    const existingSeat = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", status::text AS status
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branchId: string; status: string }>;

    if (!existingSeat[0]) {
      throw new ManagerAccountingSeatGapNotFoundException('Physical seat record not found.');
    }
    if (
      existingSeat[0].status === 'OCCUPIED' ||
      existingSeat[0].status === 'EXPIRING' ||
      existingSeat[0].status === 'BROKEN'
    ) {
      throw new ManagerAccountingSeatGapConflictException(
        true,
        'Occupied, expiring, or broken seat cannot be toggled via seat gap report.',
      );
    }

    const nextSeatStatus = status === 'maintenance' ? 'MAINTENANCE' : 'FREE';
    const businessDate = await resolveSeatGapBusinessDate(manager, libraryId);
    const seatRows = extractReturning<{ id: string }>(
      await manager.query(
        `UPDATE public.admin_seats
            SET status = $3::public.admin_seats_status_enum,
                last_maintenance_date = CASE WHEN $3::text = 'MAINTENANCE' THEN $5::date ELSE last_maintenance_date END,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid
            AND status::text NOT IN ('OCCUPIED', 'EXPIRING', 'BROKEN') AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [libraryId, id, nextSeatStatus, existingSeat[0].branchId, businessDate],
      ),
    );
    if (!seatRows[0]) {
      throw new ManagerAccountingSeatGapConflictException(true, 'Seat status changed concurrently.');
    }

    return {
      id: seatRows[0].id,
      branchId: existingSeat[0].branchId,
      resourceType: 'admin_seats',
      previousStatus: existingSeat[0].status,
      status,
    };
  }
}
