// RESPONSIBILITY: Parameterized SQL repository for manager alumni records (manager_alumni_records).
// FLOW: ManagerMembersAlumniService -> ManagerMembersAlumniRepository -> PostgreSQL (manager_alumni_records, admin_members, admin_seats, manager_seat_allocation_history)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerMembersAlumniNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type { CreateManagerAlumniRecordDto } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';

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
    branchId?: string,
  ): Promise<ManagerMembersAlumniDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `a.library_id = $1::uuid AND a.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND a.branch_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
        a.id, a.branch_id, a.member_id, m.name, m.phone,
        a.left_date::text, a.duration_label, a.exam_name, a.current_status,
        a.designation, a.testimonial, a.deposit_settlement_status,
        a.deposit_amount_minor::text, a.currency
       FROM public.manager_alumni_records a
       JOIN public.admin_members m ON m.id = a.member_id AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY a.left_date DESC, a.created_at DESC`,
      params,
    )) as AlumniRow[];

    return rows.map((r) => this.mapRow(r));
  }

  async archiveMemberAsAlumni(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerAlumniRecordDto,
  ): Promise<ManagerMembersAlumniDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id, currency
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerMembersAlumniNotFoundException('Member not found');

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
        dto.leftDate.slice(0, 10),
        dto.duration.trim(),
        dto.exam.trim(),
        dto.designation?.trim() ?? null,
        dto.testimonial?.trim() ?? null,
        dto.currentStatus.trim(),
        dto.depositSettlementStatus?.trim() || 'PENDING',
        dto.depositAmountMinor ?? 0,
        member.currency || 'INR',
      ],
    );

    if (member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'AVAILABLE', updated_at = NOW()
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

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'EXPIRED', seat_id = NULL, locker_id = NULL, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id],
    );

    const list = await this.listAlumni(manager, libraryId, member.branch_id);
    const created = list.find((a) => a.id === alumniId);
    if (!created) throw new ManagerMembersAlumniNotFoundException('Alumni record not found');
    return created;
  }
}
