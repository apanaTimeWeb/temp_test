// RESPONSIBILITY: Repository for real-time seat matrix joining admin_seats, admin_members, and admin_shifts (Rule 7).
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixRepository -> PostgreSQL (admin_seats, admin_members, admin_shifts)

import { randomUUID } from 'node:crypto';

import { ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsMatrixCellDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

@Injectable()
export class AdminSeatsMatrixRepository {
  /**
   * [Scope: TENANT_DB] Loads real-time seat occupancy matrix for a library/branch.
   */
  async getSeatMatrix(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminSeatsMatrixCellDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND s.branch_id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_seats s
       WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.seat_code, s.zone_label, s.shift_id::text AS shift_id, s.branch_id::text AS branch_id,
              s.status AS hardware_status, m.name AS student_name, m.member_code, sh.name AS shift_name,
              m.expiry_date::text AS expiry_date
       FROM public.admin_seats s
       LEFT JOIN public.admin_members m
         ON m.seat_id = s.id AND m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.status = 'ACTIVE' AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.deleted_at IS NULL
       WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL
       ORDER BY s.seat_code ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as Array<{
      id: string;
      seat_code: string;
      zone_label: string | null;
      shift_id: string | null;
      branch_id: string;
      hardware_status: string;
      student_name: string | null;
      member_code: string | null;
      shift_name: string | null;
      expiry_date: string | null;
    }>;

    const nowMs = Date.now();
    const items = rows.map((r) => {
      let occupancyStatus: AdminSeatsMatrixCellDomain['occupancyStatus'] = 'free';
      if (r.hardware_status === 'MAINTENANCE' || r.hardware_status === 'BROKEN') {
        occupancyStatus = 'maintenance';
      } else if (r.hardware_status === 'EXPIRING') {
        occupancyStatus = 'expiring';
      } else if (r.student_name || r.hardware_status === 'OCCUPIED') {
        const expMs = r.expiry_date ? Date.parse(r.expiry_date) : NaN;
        occupancyStatus = Number.isFinite(expMs) && expMs - nowMs <= 7 * 86400_000 ? 'expiring' : 'occupied';
      }
      return {
        id: r.id,
        seatCode: r.seat_code,
        zoneLabel: r.zone_label,
        shiftId: r.shift_id,
        branchId: r.branch_id,
        hardwareStatus: r.hardware_status,
        occupancyStatus,
        studentName: r.student_name,
        memberCode: r.member_code,
        shiftName: r.shift_name,
        expiryDate: r.expiry_date,
      };
    });

    return { items, total };
  }

  /**
   * [Scope: TENANT_DB] Checks if a seat currently has an active member assigned.
   */
  async hasActiveMember(manager: EntityManager, libraryId: string, seatId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found
       FROM public.admin_members
       WHERE library_id = $1::uuid AND seat_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, seatId],
    )) as Array<{ found: number }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates hardware status of a seat in the matrix.
   */
  async updateSeatStatus(manager: EntityManager, libraryId: string, seatId: string, status: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats
       SET status = $3, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, seatId, status, branchId ?? null],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Creates a seat directly from the seat matrix view.
   */
  async createSeat(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    seatCode: string,
    zoneLabel: string | null,
  ): Promise<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }> {
    try {
      const rows = (await manager.query(
        `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, 'FREE', 0)
         RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label, status`,
        [randomUUID(), libraryId, branchId, seatCode, zoneLabel],
      )) as Array<{ id: string; library_id: string; branch_id: string; seat_code: string; zone_label: string | null; status: string }>;
      const row = rows[0];
      if (!row) throw new InternalServerErrorException('SEAT_MATRIX_CREATE_EMPTY_RESULT');
      return {
        id: row.id,
        libraryId: row.library_id,
        branchId: row.branch_id,
        seatCode: row.seat_code,
        zoneLabel: row.zone_label,
        status: row.status,
      };
    } catch (err) {
      if ((err as { code?: string })?.code === '23505') {
        throw new ConflictException('Seat code already exists in this branch');
      }
      throw err;
    }
  }
}
