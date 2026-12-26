// RESPONSIBILITY: Concern-split transactional write repository toggling branch-scoped shift/seat maintenance status (Rules 7, 0G, 41, 95).
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapReportRepository -> PostgreSQL (admin_shifts, admin_seats)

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
 * [Scope: TENANT_DB] Transactional status toggle for admin_shifts or admin_seats (owners: admin-seats/admin-shifts).
 */
@Injectable()
export class ManagerAccountingSeatGapReportRepository {
  /**
   * Toggles vacant/maintenance status scoped by libraryId + optional/forced branchId; blocks overriding OCCUPIED/EXPIRING seats (409).
   */
  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: 'vacant' | 'maintenance',
    branchId?: string,
  ): Promise<ManagerSeatGapStatusUpdateOutcome> {
    const existingShift = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", COALESCE(active, true) AS active
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branchId: string; active: boolean }>;

    if (existingShift[0]) {
      const prev = existingShift[0].active ? 'vacant' : 'maintenance';
      if (status === 'maintenance') {
        const businessDate = await resolveSeatGapBusinessDate(manager, libraryId);
        const activeRows = (await manager.query(
          `SELECT COUNT(*)::int AS active_count
             FROM public.admin_members
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND shift_id = $3::uuid
              AND deleted_at IS NULL AND status = 'ACTIVE'
              AND (expiry_date IS NULL OR expiry_date >= $4::date)`,
          [libraryId, existingShift[0].branchId, id, businessDate],
        )) as Array<{ active_count?: number }>;
        if (Number(activeRows[0]?.active_count ?? 0) > 0) {
          throw new ManagerAccountingSeatGapConflictException(
            true,
            'Cannot disable shift with active assigned members.',
          );
        }
      }
      await manager.query(
        `UPDATE public.admin_shifts
            SET active = $3, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, id, status === 'vacant', existingShift[0].branchId],
      );
      return {
        id: existingShift[0].id,
        branchId: existingShift[0].branchId,
        resourceType: 'admin_shifts',
        previousStatus: prev,
        status,
      };
    }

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
      throw new ManagerAccountingSeatGapNotFoundException('Shift or seat gap record not found.');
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
