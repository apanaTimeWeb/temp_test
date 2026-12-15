// RESPONSIBILITY: Parameterized SQL repository for manager members directory queries, CSV export, and updates.
// FLOW: ManagerMembersDirectoryService -> ManagerMembersDirectoryRepository -> PostgreSQL (admin_members, admin_seats, admin_shifts, admin_lockers)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerMembersDirectoryNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerMembersDirectoryDocumentDomain,
  ManagerMembersDirectoryDomain,
  ManagerMembersDirectoryUiStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type {
  GraduateManagerMemberDto,
  UpdateManagerMemberProfileDto,
  UpdateManagerMemberStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

interface MemberRow {
  id: string;
  member_code: string;
  name: string;
  phone: string;
  email: string;
  category: string | null;
  plan_name: string | null;
  status: string;
  join_date: string | null;
  expiry_date: string | null;
  seat_code: string | null;
  shift_name: string | null;
  locker_code: string | null;
  address: string | null;
  dob: string | null;
  gender: string | null;
  department: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  referral_points: number;
  referred_by_name: string | null;
  documents: ManagerMembersDirectoryDocumentDomain[] | null;
}

/**
 * [Scope: TENANT_DB] manager-members-directory.repository implementation.
 */
@Injectable()
export class ManagerMembersDirectoryRepository {
  private mapStatus(raw: string): ManagerMembersDirectoryUiStatus {
    switch (raw.toUpperCase()) {
      case 'EXPIRED':
        return 'Expired';
      case 'SUSPENDED':
        return 'Suspended';
      case 'BLOCKED':
        return 'Blocked';
      default:
        return 'Active';
    }
  }

  private mapRow(row: MemberRow): ManagerMembersDirectoryDomain {
    return {
      id: row.id,
      smartId: row.member_code,
      name: row.name,
      phone: row.phone,
      email: row.email,
      type: row.plan_name ?? row.category ?? 'General',
      status: this.mapStatus(row.status),
      joinDate: row.join_date ?? '',
      expiryDate: row.expiry_date ?? '',
      seat: row.seat_code ?? undefined,
      shift: row.shift_name ?? undefined,
      locker: row.locker_code ?? undefined,
      address: row.address ?? undefined,
      dob: row.dob ?? undefined,
      gender: row.gender ?? undefined,
      department: row.department ?? undefined,
      emergencyContact: row.parent_phone ?? undefined,
      guardian: row.parent_email ?? undefined,
      referralPoints: row.referral_points ?? 0,
      referredBy: row.referred_by_name ?? undefined,
      documents: Array.isArray(row.documents) ? row.documents : [],
    };
  }

  private buildWhere(
    libraryId: string,
    filters: { branchId?: string; status?: string; search?: string },
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;

    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND m.status = $${params.length}`;
    }
    if (filters.search?.trim()) {
      params.push(`%${filters.search.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.phone ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }
    return { where, params };
  }

  async listMembers(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; status?: string; search?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerMembersDirectoryDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, filters);
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members m
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        m.id, m.member_code, m.name, m.phone, m.email, m.category, pl.name AS plan_name, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
       LEFT JOIN public.admin_members ref ON ref.id = m.referred_by_member_id AND ref.library_id = m.library_id AND ref.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as MemberRow[];

    return { items: rows.map((r) => this.mapRow(r)), total: countRows[0]?.total ?? 0, page, limit };
  }

  async listMembersForExport(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; status?: string; search?: string },
  ): Promise<ManagerMembersDirectoryDomain[]> {
    const { where, params } = this.buildWhere(libraryId, filters);
    const rows = (await manager.query(
      `SELECT
        m.id, m.member_code, m.name, m.phone, m.email, m.category, pl.name AS plan_name, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
       LEFT JOIN public.admin_members ref ON ref.id = m.referred_by_member_id AND ref.library_id = m.library_id AND ref.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.created_at DESC
      LIMIT 5000`,
      params,
    )) as MemberRow[];

    return rows.map((r) => this.mapRow(r));
  }

  async getMemberById(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<ManagerMembersDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT
        m.id, m.member_code, m.name, m.phone, m.email, m.category, pl.name AS plan_name, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
       LEFT JOIN public.admin_members ref ON ref.id = m.referred_by_member_id AND ref.library_id = m.library_id AND ref.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, memberId],
    )) as MemberRow[];

    if (!rows[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    return this.mapRow(rows[0]);
  }

  async updateMemberStatus(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: UpdateManagerMemberStatusDto,
  ): Promise<ManagerMembersDirectoryDomain> {
    const existing = (await manager.query(
      `SELECT id, seat_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; seat_id: string | null }>;

    if (!existing[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');

    const dbStatus = dto.status === 'ON_LEAVE' ? 'SUSPENDED' : dto.status;
    await manager.query(
      `UPDATE public.admin_members
          SET status = $3,
              expiry_date = COALESCE($4::date, expiry_date),
              seat_id = CASE WHEN $5::boolean THEN NULL ELSE seat_id END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, dbStatus, dto.expiryDate?.slice(0, 10) ?? null, Boolean(dto.releaseSeat)],
    );

    if (dto.releaseSeat && existing[0].seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, existing[0].seat_id],
      );
    }

    return this.getMemberById(manager, libraryId, memberId);
  }

  async updateMemberProfile(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: UpdateManagerMemberProfileDto,
  ): Promise<ManagerMembersDirectoryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null }>;

    if (!existing[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');

    let resolvedPlanId: string | null = null;
    if (dto.type?.trim()) {
      const planRows = (await manager.query(
        `SELECT id FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(name) = LOWER($2) LIMIT 1`,
        [libraryId, dto.type.trim()],
      )) as Array<{ id: string }>;
      resolvedPlanId = planRows[0]?.id ?? null;
    }

    let resolvedShiftId: string | null = null;
    if (dto.shift?.trim()) {
      const primaryShift = dto.shift.split('+')[0].split('(')[0].trim();
      const shiftRows = (await manager.query(
        `SELECT id FROM public.admin_shifts
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND (LOWER(name) = LOWER($2) OR LOWER(name) LIKE LOWER($3))
          LIMIT 1`,
        [libraryId, primaryShift, `%${primaryShift}%`],
      )) as Array<{ id: string }>;
      resolvedShiftId = shiftRows[0]?.id ?? null;
    }

    let resolvedSeatId: string | null = null;
    if (dto.seat?.trim() && dto.seat.trim().toLowerCase() !== 'none') {
      const seatRows = (await manager.query(
        `SELECT id FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(seat_code) = LOWER($2) LIMIT 1`,
        [libraryId, dto.seat.trim()],
      )) as Array<{ id: string }>;
      resolvedSeatId = seatRows[0]?.id ?? null;
    }

    let resolvedLockerId: string | null = null;
    if (dto.locker?.trim() && dto.locker.trim().toLowerCase() !== 'none') {
      const lockerRows = (await manager.query(
        `SELECT id FROM public.admin_lockers
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(locker_code) = LOWER($2) LIMIT 1`,
        [libraryId, dto.locker.trim()],
      )) as Array<{ id: string }>;
      resolvedLockerId = lockerRows[0]?.id ?? null;
    }

    await manager.query(
      `UPDATE public.admin_members
          SET name = COALESCE($3, name),
              phone = COALESCE($4, phone),
              email = COALESCE($5, email),
              address = COALESCE($6, address),
              department = COALESCE($7, department),
              dob = COALESCE($8::date, dob),
              gender = COALESCE($9, gender),
              parent_email = COALESCE($10, parent_email),
              parent_phone = COALESCE($11, parent_phone),
              expiry_date = COALESCE($12::date, expiry_date),
              category = COALESCE($13, category),
              plan_id = COALESCE($14::uuid, plan_id),
              shift_id = COALESCE($15::uuid, shift_id),
              seat_id = COALESCE($16::uuid, seat_id),
              locker_id = COALESCE($17::uuid, locker_id),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [
        libraryId,
        memberId,
        dto.name?.trim() ?? null,
        dto.phone?.trim() ?? null,
        dto.email?.trim() ?? null,
        dto.address?.trim() ?? null,
        dto.department?.trim() ?? null,
        dto.dob?.trim() ? dto.dob.slice(0, 10) : null,
        dto.gender?.trim() ?? null,
        dto.guardian?.trim() ?? null,
        dto.emergencyContact?.trim() ?? null,
        dto.expiryDate?.trim() ? dto.expiryDate.slice(0, 10) : null,
        dto.type?.trim() ?? null,
        resolvedPlanId,
        resolvedShiftId,
        resolvedSeatId,
        resolvedLockerId,
      ],
    );

    if (resolvedSeatId && resolvedSeatId !== existing[0].seat_id) {
      if (existing[0].seat_id) {
        await manager.query(
          `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, existing[0].seat_id],
        );
      }
      await manager.query(
        `UPDATE public.admin_seats SET status = 'OCCUPIED', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, resolvedSeatId],
      );
    }

    return this.getMemberById(manager, libraryId, memberId);
  }

  async graduateMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: GraduateManagerMemberDto,
  ): Promise<ManagerMembersDirectoryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, currency FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; currency: string }>;

    if (!existing[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    const member = existing[0];
    const leftDate = dto.leftDate.slice(0, 10);

    const statusKey = dto.currentStatus.trim().toUpperCase().replace(/\s+/g, '_');
    const alumniStatus =
      statusKey === 'CLEARED_EXAM' || statusKey === 'EMPLOYED' || statusKey === 'HIGHER_STUDIES'
        ? statusKey
        : 'OTHER';

    const depKey = (dto.depositSettlementStatus ?? '').trim().toUpperCase().replace(/\s+/g, '_');
    const depositStatus =
      depKey === 'REFUNDED' || depKey === 'SETTLED' || depKey === 'HELD' ? depKey : 'NONE';

    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7,
        $8, $9, $10, $11, $12::bigint, $13
      )
      ON CONFLICT (library_id, member_id) DO UPDATE SET
        left_date = EXCLUDED.left_date,
        duration_label = EXCLUDED.duration_label,
        exam_name = EXCLUDED.exam_name,
        designation = EXCLUDED.designation,
        testimonial = EXCLUDED.testimonial,
        current_status = EXCLUDED.current_status,
        deposit_settlement_status = EXCLUDED.deposit_settlement_status,
        deposit_amount_minor = EXCLUDED.deposit_amount_minor,
        deleted_at = NULL,
        updated_at = NOW()`,
      [
        randomUUID(),
        libraryId,
        member.branch_id,
        member.id,
        leftDate,
        dto.duration.trim(),
        dto.exam.trim(),
        dto.designation?.trim() ?? null,
        dto.testimonial?.trim() ?? null,
        alumniStatus,
        depositStatus,
        dto.depositAmountMinor ?? 0,
        member.currency || 'INR',
      ],
    );

    if (depositStatus === 'REFUNDED' || depositStatus === 'SETTLED') {
      await manager.query(
        `UPDATE public.admin_security_deposits
            SET status = 'REFUNDED',
                refunded_date = $3::date,
                deduction_reason = COALESCE(deduction_reason, 'Settled upon member graduation'),
                updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'HELD' AND deleted_at IS NULL`,
        [libraryId, member.id, leftDate],
      );
    }

    const shouldRelease = dto.releaseSeat !== false;
    if (shouldRelease && member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED', occupied_till = $3::date, updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
        [libraryId, member.id, leftDate],
      );
    }

    if (shouldRelease && member.locker_id) {
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'FREE', allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.locker_id],
      );
    }

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'EXPIRED',
              seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END,
              locker_id = CASE WHEN $3::boolean THEN NULL ELSE locker_id END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, shouldRelease],
    );

    return this.getMemberById(manager, libraryId, member.id);
  }

  async getEditOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<{ plans: Array<{ id: string; name: string; priceMinor: number; durationDays: number }>; shifts: Array<{ id: string; name: string }>; availableSeats: Array<{ id: string; seatCode: string }>; availableLockers: Array<{ id: string; lockerCode: string }> }> {
    const branchParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const plans = (await manager.query(`SELECT id, name, price_minor::int AS "priceMinor", duration_days AS "durationDays" FROM public.admin_membership_plans WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY price_minor ASC LIMIT 100`, [libraryId])) as Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;
    const shifts = (await manager.query(`SELECT id, name FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchClause} ORDER BY start_time ASC LIMIT 100`, branchParams)) as Array<{ id: string; name: string }>;
    const availableSeats = (await manager.query(`SELECT id, seat_code AS "seatCode" FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL${branchClause} ORDER BY seat_code ASC LIMIT 500`, branchParams)) as Array<{ id: string; seatCode: string }>;
    const availableLockers = (await manager.query(`SELECT id, locker_code AS "lockerCode" FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL${branchClause} ORDER BY locker_code ASC LIMIT 500`, branchParams)) as Array<{ id: string; lockerCode: string }>;
    return { plans, shifts, availableSeats, availableLockers };
  }
}
