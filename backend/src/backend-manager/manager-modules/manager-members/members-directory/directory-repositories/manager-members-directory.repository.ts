// RESPONSIBILITY: Parameterized SQL repository for manager members directory queries, CSV export, and updates.
// FLOW: ManagerMembersDirectoryService -> ManagerMembersDirectoryRepository -> PostgreSQL (admin_members, admin_seats, admin_shifts, admin_lockers)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable } from '@nestjs/common';

import { ManagerMembersDirectoryNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerMembersDirectoryDocumentDomain,
  ManagerMembersDirectoryDomain,
  ManagerMembersDirectoryUiStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type { UpdateManagerMemberProfileDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

interface MemberRow {
  id: string;
  member_code: string;
  name: string;
  phone: string;
  email: string;
  category: string | null;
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
      type: row.category ?? 'General',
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
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members m
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        m.id, m.member_code, m.name, m.phone, m.email, m.category, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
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
        m.id, m.member_code, m.name, m.phone, m.email, m.category, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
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
        m.id, m.member_code, m.name, m.phone, m.email, m.category, m.status,
        m.join_date::text, m.expiry_date::text,
        s.seat_code, sh.name AS shift_name, lk.locker_code,
        m.address, m.dob::text, m.gender, m.department,
        m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
        ref.name AS referred_by_name, m.documents
       FROM public.admin_members m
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
    status: string,
  ): Promise<ManagerMembersDirectoryDomain> {
    const existing = (await manager.query(
      `SELECT id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string }>;

    if (!existing[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');

    await manager.query(
      `UPDATE public.admin_members
          SET status = $3, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, status],
    );

    return this.getMemberById(manager, libraryId, memberId);
  }

  async updateMemberProfile(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: UpdateManagerMemberProfileDto,
  ): Promise<ManagerMembersDirectoryDomain> {
    const existing = (await manager.query(
      `SELECT id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string }>;

    if (!existing[0]) throw new ManagerMembersDirectoryNotFoundException('Member not found');

    await manager.query(
      `UPDATE public.admin_members
          SET name = COALESCE($3, name),
              phone = COALESCE($4, phone),
              email = COALESCE($5, email),
              address = COALESCE($6, address),
              department = COALESCE($7, department),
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
      ],
    );

    return this.getMemberById(manager, libraryId, memberId);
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
