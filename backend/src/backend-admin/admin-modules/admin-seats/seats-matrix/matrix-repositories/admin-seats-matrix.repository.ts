// RESPONSIBILITY: Repository for real-time seat matrix joining admin_seats, admin_members, and admin_shifts (Rule 7).
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixRepository -> PostgreSQL (admin_seats, admin_members, admin_shifts)

import { randomUUID } from 'node:crypto';

import { ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSeatsMatrixCellDomain,
  AdminSeatsMatrixOptionsDomain,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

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
      `SELECT s.id::text AS id, s.seat_code, s.zone_label, COALESCE(m.shift_id, s.shift_id)::text AS shift_id,
              s.branch_id::text AS branch_id, b.name AS branch_name,
              s.status AS hardware_status, m.name AS student_name, m.member_code, m.phone,
              sh.name AS shift_name, p.name AS plan_name, l.locker_code,
              m.join_date::text AS valid_from, m.expiry_date::text AS expiry_date
       FROM public.admin_seats s
       LEFT JOIN public.branches b
         ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT mem.id, mem.name, mem.member_code, mem.phone, mem.shift_id, mem.plan_id, mem.locker_id, mem.join_date, mem.expiry_date
         FROM public.admin_members mem
         WHERE mem.seat_id = s.id AND mem.library_id = s.library_id AND mem.branch_id = s.branch_id
           AND UPPER(mem.status::text) IN ('ACTIVE', 'EXPIRING') AND mem.deleted_at IS NULL
         ORDER BY mem.created_at DESC
         LIMIT 1
       ) m ON true
       LEFT JOIN public.admin_shifts sh
         ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p
         ON p.id = m.plan_id AND p.library_id = s.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_lockers l
         ON l.id = m.locker_id AND l.library_id = s.library_id AND l.deleted_at IS NULL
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
      branch_name?: string | null;
      hardware_status: string;
      student_name: string | null;
      member_code: string | null;
      phone?: string | null;
      shift_name: string | null;
      plan_name?: string | null;
      locker_code?: string | null;
      valid_from?: string | null;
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
        branchName: r.branch_name ?? null,
        hardwareStatus: r.hardware_status,
        occupancyStatus,
        studentName: r.student_name,
        memberCode: r.member_code,
        phone: r.phone ?? null,
        shiftName: r.shift_name,
        planName: r.plan_name ?? null,
        lockerCode: r.locker_code ?? null,
        validFrom: r.valid_from ?? null,
        expiryDate: r.expiry_date,
      };
    });

    return { items, total };
  }

  /**
   * [Scope: TENANT_DB] Loads real DB shift, plan, and free locker choices for seat allocation modals.
   */
  async getMatrixOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminSeatsMatrixOptionsDomain> {
    const branchParams = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const shifts = (await manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime"
       FROM public.admin_shifts
       WHERE library_id = $1::uuid${branchClause} AND active = true AND deleted_at IS NULL
       ORDER BY start_time ASC, name ASC`,
      branchParams,
    )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;

    const planParams = branchId ? [libraryId, branchId] : [libraryId];
    const planBranchFilter = branchId
      ? ` AND (branch_applicability IS NULL OR UPPER(branch_applicability) = 'ALL' OR branch_applicability ILIKE '%' || $2 || '%')`
      : '';
    const plans = (await manager.query(
      `SELECT id::text AS id, name, duration_days AS "durationDays"
       FROM public.admin_membership_plans
       WHERE library_id = $1::uuid AND status = 'ACTIVE' AND deleted_at IS NULL${planBranchFilter}
       ORDER BY duration_days ASC, name ASC`,
      planParams,
    )) as Array<{ id: string; name: string; durationDays: number }>;

    const lockers = (await manager.query(
      `SELECT id::text AS id, locker_code AS "lockerCode"
       FROM public.admin_lockers
       WHERE library_id = $1::uuid${branchClause} AND status = 'FREE' AND deleted_at IS NULL
       ORDER BY locker_code ASC`,
      branchParams,
    )) as Array<{ id: string; lockerCode: string }>;

    return { shifts, plans, lockers };
  }

  /**
   * [Scope: TENANT_DB] Checks if a seat currently has an active member assigned.
   */
  async hasActiveMember(manager: EntityManager, libraryId: string, seatId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found
       FROM public.admin_members
       WHERE library_id = $1::uuid AND seat_id = $2::uuid AND UPPER(status::text) IN ('ACTIVE', 'EXPIRING') AND deleted_at IS NULL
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
   * [Scope: TENANT_DB] Persists seat allocation to admin_members + admin_seats (+ optional admin_lockers).
   */
  async allocateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    input: {
      studentName: string;
      smartId?: string;
      phone?: string;
      shiftId?: string;
      shiftName?: string;
      planId?: string;
      planName?: string;
      lockerCode?: string;
      expiryDate?: string;
    },
    branchId?: string,
  ): Promise<{ id: string; status: string; memberId: string } | null> {
    const seatRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, seat_code, status
       FROM public.admin_seats
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       FOR UPDATE`,
      [libraryId, seatId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; seat_code: string; status: string }>;
    const seat = seatRows[0];
    if (!seat) return null;
    if (seat.status === 'MAINTENANCE' || seat.status === 'BROKEN') {
      throw new ConflictException('Seat is under maintenance and cannot be allocated');
    }
    const alreadyOccupied = await this.hasActiveMember(manager, libraryId, seatId);
    if (alreadyOccupied) {
      throw new ConflictException('Seat already has an active member assigned');
    }

    let resolvedShiftId: string | null = input.shiftId ?? null;
    if (!resolvedShiftId && input.shiftName?.trim()) {
      const shRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_shifts
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, seat.branch_id, input.shiftName.trim()],
      )) as Array<{ id: string }>;
      resolvedShiftId = shRows[0]?.id ?? null;
    }

    let resolvedPlanId: string | null = input.planId ?? null;
    if (!resolvedPlanId && input.planName?.trim()) {
      const plRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_membership_plans
         WHERE library_id = $1::uuid AND LOWER(name) = LOWER($2) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, input.planName.trim()],
      )) as Array<{ id: string }>;
      resolvedPlanId = plRows[0]?.id ?? null;
    }

    let resolvedLockerId: string | null = null;
    if (input.lockerCode?.trim()) {
      const lkRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_lockers
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(locker_code) = LOWER($3) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, seat.branch_id, input.lockerCode.trim()],
      )) as Array<{ id: string }>;
      resolvedLockerId = lkRows[0]?.id ?? null;
    }

    const cleanCode = input.smartId?.trim() || null;
    const cleanPhone = input.phone?.trim() || null;
    const expiryDate = input.expiryDate?.trim() || new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

    let existingMemberId: string | null = null;
    if (cleanCode || cleanPhone) {
      const memRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_members
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           AND (($3::text IS NOT NULL AND UPPER(member_code) = UPPER($3)) OR ($4::text IS NOT NULL AND phone = $4))
         ORDER BY created_at DESC LIMIT 1`,
        [libraryId, seat.branch_id, cleanCode, cleanPhone],
      )) as Array<{ id: string }>;
      existingMemberId = memRows[0]?.id ?? null;
    }

    let memberId = existingMemberId;
    if (memberId) {
      await manager.query(
        `UPDATE public.admin_members
         SET name = $3,
             member_code = COALESCE($4, member_code),
             phone = COALESCE($5, phone),
             seat_id = $6::uuid,
             shift_id = COALESCE($7::uuid, shift_id),
             plan_id = COALESCE($8::uuid, plan_id),
             locker_id = COALESCE($9::uuid, locker_id),
             expiry_date = $10::date,
             status = 'ACTIVE',
             updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, memberId, input.studentName.trim(), cleanCode, cleanPhone, seatId, resolvedShiftId, resolvedPlanId, resolvedLockerId, expiryDate],
      );
    } else {
      memberId = randomUUID();
      const generatedEmail = `member-${memberId.slice(0, 12)}@library.local`;
      await manager.query(
        `INSERT INTO public.admin_members (
           id, library_id, branch_id, member_code, name, email, phone,
           plan_id, shift_id, seat_id, locker_id, status, fee_status, join_date, expiry_date
         ) VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
           $8::uuid, $9::uuid, $10::uuid, $11::uuid, 'ACTIVE', 'PAID', CURRENT_DATE, $12::date
         )`,
        [
          memberId,
          libraryId,
          seat.branch_id,
          cleanCode ?? `SL-${seat.seat_code}`,
          input.studentName.trim(),
          generatedEmail,
          cleanPhone ?? '0000000000',
          resolvedPlanId,
          resolvedShiftId,
          seatId,
          resolvedLockerId,
          expiryDate,
        ],
      );
    }

    if (resolvedLockerId) {
      await manager.query(
        `UPDATE public.admin_lockers
         SET status = 'OCCUPIED', allotted_member_id = $3::uuid, seat_number = $4,
             allotted_date = CURRENT_DATE, expiry_date = $5::date, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, resolvedLockerId, memberId, seat.seat_code, expiryDate],
      );
    }

    await manager.query(
      `UPDATE public.admin_seats
       SET status = 'OCCUPIED', shift_id = COALESCE($3::uuid, shift_id), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, seatId, resolvedShiftId],
    );

    return { id: seatId, status: 'OCCUPIED', memberId };
  }

  /**
   * [Scope: TENANT_DB] Releases seat from active member assignment and marks hardware FREE.
   */
  async vacateSeat(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
    const seatRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats
       SET status = 'FREE', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, seatId, branchId ?? null],
    )) as Array<{ id: string }>;
    if (!seatRows[0]) return false;

    await manager.query(
      `UPDATE public.admin_members
       SET seat_id = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND seat_id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, seatId],
    );
    return true;
  }

  /**
   * [Scope: TENANT_DB] Updates assigned shift for seat and its active member in PostgreSQL.
   */
  async updateSeatShift(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    shiftName: string,
    shiftId?: string,
    branchId?: string,
  ): Promise<{ id: string; shiftId: string | null; shiftName: string } | null> {
    const seatRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id
       FROM public.admin_seats
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, seatId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string }>;
    const seat = seatRows[0];
    if (!seat) return null;

    let resolvedShiftId: string | null = shiftId ?? null;
    let resolvedShiftName = shiftName.trim();
    if (!resolvedShiftId) {
      const shRows = (await manager.query(
        `SELECT id::text AS id, name FROM public.admin_shifts
         WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, seat.branch_id, resolvedShiftName],
      )) as Array<{ id: string; name: string }>;
      if (shRows[0]) {
        resolvedShiftId = shRows[0].id;
        resolvedShiftName = shRows[0].name;
      }
    }

    if (resolvedShiftId) {
      await manager.query(
        `UPDATE public.admin_seats
         SET shift_id = $3::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, seatId, resolvedShiftId],
      );
      await manager.query(
        `UPDATE public.admin_members
         SET shift_id = $3::uuid, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND seat_id = $2::uuid AND UPPER(status::text) IN ('ACTIVE', 'EXPIRING') AND deleted_at IS NULL`,
        [libraryId, seatId, resolvedShiftId],
      );
    }

    return { id: seatId, shiftId: resolvedShiftId, shiftName: resolvedShiftName };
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
    status = 'FREE',
  ): Promise<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }> {
    try {
      const rows = (await manager.query(
        `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, 0)
         RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label, status`,
        [randomUUID(), libraryId, branchId, seatCode, zoneLabel, status],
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
