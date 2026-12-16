// RESPONSIBILITY: Parameterized SQL repository for manager alumni records (manager_alumni_records).
// FLOW: ManagerMembersAlumniService -> ManagerMembersAlumniRepository -> PostgreSQL (manager_alumni_records, admin_members, admin_seats, manager_seat_allocation_history)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerMembersAlumniNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import {
  ManagerAlumniCurrentStatus,
  ManagerAlumniDepositStatus,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-record.entity.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  CreateManagerAlumniRecordDto,
  ManagerMembersAlumniListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';

interface AlumniRow {
  id: string;
  branch_id: string;
  member_id: string;
  name: string;
  phone: string;
  left_date: string;
  duration_label: string;
  exam_name: string;
  current_status: string;
  designation: string | null;
  testimonial: string | null;
  deposit_settlement_status: string;
  deposit_amount_minor: string;
  currency: string;
}

/**
 * [Scope: TENANT_DB] manager-members-alumni.repository implementation.
 */
function normalizeCurrentStatus(raw: string): ManagerAlumniCurrentStatus {
  const key = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (key === 'CLEARED_EXAM') return ManagerAlumniCurrentStatus.CLEARED_EXAM;
  if (key === 'EMPLOYED') return ManagerAlumniCurrentStatus.EMPLOYED;
  if (key === 'HIGHER_STUDIES') return ManagerAlumniCurrentStatus.HIGHER_STUDIES;
  return ManagerAlumniCurrentStatus.OTHER;
}

function normalizeDepositStatus(raw?: string): ManagerAlumniDepositStatus {
  const key = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '_');
  if (key === 'REFUNDED') return ManagerAlumniDepositStatus.REFUNDED;
  if (key === 'SETTLED') return ManagerAlumniDepositStatus.SETTLED;
  if (key === 'HELD') return ManagerAlumniDepositStatus.HELD;
  return ManagerAlumniDepositStatus.NONE;
}

@Injectable()
export class ManagerMembersAlumniRepository {
  private mapRow(row: AlumniRow): ManagerMembersAlumniDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      name: row.name,
      phone: row.phone,
      leftDate: row.left_date,
      duration: row.duration_label,
      exam: row.exam_name,
      currentStatus: row.current_status,
      ...(row.designation ? { designation: row.designation } : {}),
      ...(row.testimonial ? { testimonial: row.testimonial } : {}),
      depositSettlementStatus: row.deposit_settlement_status,
      depositAmountMinor: Number(row.deposit_amount_minor),
      currency: row.currency,
    };
  }

  async listAlumni(
    manager: EntityManager,
    libraryId: string,
    query: ManagerMembersAlumniListQueryDto,
  ): Promise<{ items: ManagerMembersAlumniDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `a.library_id = $1::uuid AND a.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (LOWER(m.name) LIKE LOWER($${params.length}) OR LOWER(COALESCE(a.exam_name, '')) LIKE LOWER($${params.length}) OR LOWER(COALESCE(a.designation, '')) LIKE LOWER($${params.length}))`;
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_alumni_records a
         JOIN public.admin_members m
           ON m.id = a.member_id
          AND m.library_id = a.library_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        a.id, a.branch_id, a.member_id, m.name, m.phone,
        a.left_date::text, a.duration_label, a.exam_name, a.current_status,
        a.designation, a.testimonial, a.deposit_settlement_status,
        a.deposit_amount_minor::text, a.currency
       FROM public.manager_alumni_records a
       JOIN public.admin_members m
         ON m.id = a.member_id
        AND m.library_id = a.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY a.left_date DESC, a.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AlumniRow[];

    return { items: rows.map((r) => this.mapRow(r)), total: countRows[0]?.total ?? 0, page, limit };
  }

  private async getById(
    manager: EntityManager,
    libraryId: string,
    alumniId: string,
  ): Promise<ManagerMembersAlumniDomain> {
    const rows = (await manager.query(
      `SELECT
        a.id, a.branch_id, a.member_id, m.name, m.phone,
        a.left_date::text, a.duration_label, a.exam_name, a.current_status,
        a.designation, a.testimonial, a.deposit_settlement_status,
        a.deposit_amount_minor::text, a.currency
       FROM public.manager_alumni_records a
       JOIN public.admin_members m
         ON m.id = a.member_id
        AND m.library_id = a.library_id
        AND m.deleted_at IS NULL
      WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND a.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, alumniId],
    )) as AlumniRow[];
    if (!rows[0]) throw new ManagerMembersAlumniNotFoundException('Alumni record not found');
    return this.mapRow(rows[0]);
  }

  async archiveMemberAsAlumni(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerAlumniRecordDto,
  ): Promise<ManagerMembersAlumniDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, currency
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerMembersAlumniNotFoundException('Member not found');

    const currentStatus = normalizeCurrentStatus(dto.currentStatus);
    const depositStatus = normalizeDepositStatus(dto.depositSettlementStatus);
    const leftDate = dto.leftDate.slice(0, 10);

    const alumniId = randomUUID();
    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7,
        $8, $9, $10, $11, $12::bigint, $13
      )`,
      [
        alumniId,
        libraryId,
        member.branch_id,
        member.id,
        leftDate,
        dto.duration.trim(),
        dto.exam.trim(),
        dto.designation?.trim() ?? null,
        dto.testimonial?.trim() ?? null,
        currentStatus,
        depositStatus,
        dto.depositAmountMinor ?? 0,
        member.currency || 'INR',
      ],
    );

    if (
      depositStatus === ManagerAlumniDepositStatus.REFUNDED ||
      depositStatus === ManagerAlumniDepositStatus.SETTLED
    ) {
      await manager.query(
        `UPDATE public.admin_security_deposits
            SET status = 'REFUNDED',
                refunded_date = $3::date,
                deduction_reason = COALESCE(deduction_reason, 'Settled upon alumni archival'),
                updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'HELD' AND deleted_at IS NULL`,
        [libraryId, member.id, leftDate],
      );
    }

    if (member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED', occupied_till = $3::date, updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
        [libraryId, member.id, dto.leftDate.slice(0, 10)],
      );
    }

    if (member.locker_id) {
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'FREE', allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.locker_id],
      );
    }

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'EXPIRED', seat_id = NULL, locker_id = NULL, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id],
    );

    return this.getById(manager, libraryId, alumniId);
  }

  async listActiveMembers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<
    Array<{
      id: string;
      memberCode: string;
      name: string;
      phone: string;
      department: string | null;
      status: string;
      seat: string | null;
      securityDeposit: number;
    }>
  > {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status IN ('ACTIVE', 'SUSPENDED')`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, m.department, m.status,
              s.seat_code AS seat,
              COALESCE((
                SELECT SUM(d.deposit_amount_minor)::bigint
                  FROM public.admin_security_deposits d
                 WHERE d.library_id = m.library_id
                   AND d.member_id = m.id
                   AND d.status = 'HELD'
                   AND d.deleted_at IS NULL
              ), 0)::text AS "heldDepositMinor"
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id
          AND s.library_id = m.library_id
          AND s.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC
        LIMIT 200`,
      params,
    )) as Array<{
      id: string;
      memberCode: string;
      name: string;
      phone: string;
      department: string | null;
      status: string;
      seat: string | null;
      heldDepositMinor: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      memberCode: row.memberCode,
      name: row.name,
      phone: row.phone,
      department: row.department,
      status: row.status,
      seat: row.seat,
      securityDeposit: Math.round(Number(row.heldDepositMinor || 0) / 100),
    }));
  }

  async deleteAlumniRecord(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ id: string }> {
    const rows = (await manager.query(
      `UPDATE public.manager_alumni_records
          SET deleted_at = CURRENT_TIMESTAMP,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid
          AND id = $2::uuid
          AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    )) as Array<{ id: string }>;

    if (!rows[0]) {
      throw new ManagerMembersAlumniNotFoundException('Alumni record not found');
    }

    return { id: rows[0].id };
  }
}
