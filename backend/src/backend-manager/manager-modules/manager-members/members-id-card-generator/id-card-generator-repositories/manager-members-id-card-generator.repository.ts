// RESPONSIBILITY: Parameterized SQL repository for manager member ID cards (manager_member_id_cards).
// FLOW: ManagerMembersIdCardGeneratorService -> ManagerMembersIdCardGeneratorRepository -> PostgreSQL (manager_member_id_cards, admin_members, admin_shifts, admin_seats)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerMembersIdCardNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type { GenerateManagerIdCardDto } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';

interface IdCardRow {
  id: string;
  branch_id: string;
  member_id: string;
  member_name: string;
  member_code: string;
  phone: string;
  shift_name: string | null;
  seat_code: string | null;
  card_number: string;
  qr_payload: string;
  template_code: string;
  issued_date: string;
  expiry_date: string | null;
  print_count: number;
  status: string;
}

/**
 * [Scope: TENANT_DB] manager-members-id-card-generator.repository implementation.
 */
@Injectable()
export class ManagerMembersIdCardGeneratorRepository {
  private mapRow(row: IdCardRow): ManagerMemberIdCardDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      memberName: row.member_name,
      smartId: row.member_code,
      phone: row.phone,
      shift: row.shift_name ?? 'Unassigned',
      seat: row.seat_code ?? 'Unassigned',
      cardNumber: row.card_number,
      qrPayload: row.qr_payload,
      templateCode: row.template_code,
      issuedDate: row.issued_date,
      expiryDate: row.expiry_date,
      printCount: row.print_count,
      status: row.status,
    };
  }

  async listIdCards(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; memberId?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerMemberIdCardDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `c.library_id = $1::uuid AND c.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND c.branch_id = $${params.length}::uuid`;
    }
    if (filters.memberId) {
      params.push(filters.memberId);
      where += ` AND c.member_id = $${params.length}::uuid`;
    }

    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_member_id_cards c
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        c.id, c.branch_id, c.member_id, m.name AS member_name, m.member_code, m.phone,
        sh.name AS shift_name, s.seat_code,
        c.card_number, c.qr_payload, c.template_code, c.issued_date::text,
        c.expiry_date::text, c.print_count, c.status
       FROM public.manager_member_id_cards c
       JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = c.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = c.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY c.issued_date DESC, c.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as IdCardRow[];

    return { items: rows.map((r) => this.mapRow(r)), total: countRows[0]?.total ?? 0, page, limit };
  }

  private async getById(
    manager: EntityManager,
    libraryId: string,
    cardId: string,
  ): Promise<ManagerMemberIdCardDomain> {
    const rows = (await manager.query(
      `SELECT
        c.id, c.branch_id, c.member_id, m.name AS member_name, m.member_code, m.phone,
        sh.name AS shift_name, s.seat_code,
        c.card_number, c.qr_payload, c.template_code, c.issued_date::text,
        c.expiry_date::text, c.print_count, c.status
       FROM public.manager_member_id_cards c
       JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = c.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = c.library_id AND s.deleted_at IS NULL
      WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND c.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, cardId],
    )) as IdCardRow[];
    if (!rows[0]) throw new ManagerMembersIdCardNotFoundException('ID card not found');
    return this.mapRow(rows[0]);
  }

  async generateCard(
    manager: EntityManager,
    libraryId: string,
    dto: GenerateManagerIdCardDto,
  ): Promise<ManagerMemberIdCardDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, member_code, expiry_date::text
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; member_code: string; expiry_date: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerMembersIdCardNotFoundException('Member not found');

    const cardId = randomUUID();
    const cardNumber = `CARD-${member.member_code}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const qrPayload = JSON.stringify({ libraryId, memberId: member.id, smartId: member.member_code, cardNumber });
    const issuedDate = new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.manager_member_id_cards (
        id, library_id, branch_id, member_id, card_number, qr_payload, template_code, issued_date, expiry_date, print_count, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8::date, $9::date, 0, 'ACTIVE')`,
      [
        cardId,
        libraryId,
        member.branch_id,
        member.id,
        cardNumber,
        qrPayload,
        dto.templateCode?.trim() || 'STANDARD_QR',
        issuedDate,
        member.expiry_date,
      ],
    );

    return this.getById(manager, libraryId, cardId);
  }

  async recordPrint(
    manager: EntityManager,
    libraryId: string,
    cardId: string,
  ): Promise<ManagerMemberIdCardDomain> {
    const existing = (await manager.query(
      `SELECT id FROM public.manager_member_id_cards
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, cardId],
    )) as Array<{ id: string }>;

    if (!existing[0]) throw new ManagerMembersIdCardNotFoundException('ID card not found');

    await manager.query(
      `UPDATE public.manager_member_id_cards
          SET print_count = print_count + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, cardId],
    );

    return this.getById(manager, libraryId, cardId);
  }

  async listCandidates(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ) {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return manager.query(
      `SELECT
        m.id, m.member_code AS "smartId", m.name, COALESCE(NULLIF(TRIM(m.phone), ''), '0000000') AS phone, m.status,
        COALESCE(m.join_date::text, TO_CHAR(m.created_at, 'YYYY-MM-DD')) AS joined, m.expiry_date::text AS "expiryDate",
        m.department AS college, COALESCE(sh.name, 'Unassigned') AS shift,
        COALESCE(s.seat_code, 'Unassigned') AS seat, lk.locker_code AS locker,
        COALESCE(b.name, 'Library Branch') AS branch,
        bs.wifi_ssid AS "wifiSsid", bs.wifi_password AS "wifiPassword",
        bs.support_phone AS "helpdeskPhone", m.parent_phone AS "emergencyPhone",
        COALESCE(sub.plan_name, m.category, 'Monthly') AS plan,
        COALESCE(sub.due_minor, 0)::int AS "dueMinor", COALESCE(sub.currency, 'INR') AS currency,
        idc.card_id AS "cardId", idc.card_number AS "cardNumber", COALESCE(idc.print_count, 0)::int AS "printCount"
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
       LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_branch_settings bs ON bs.branch_id = m.branch_id AND bs.library_id = m.library_id AND bs.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT COALESCE(p.name, 'Monthly') AS plan_name, sub_i.due_amount_minor AS due_minor, sub_i.currency
           FROM public.manager_member_subscriptions sub_i
           LEFT JOIN public.admin_membership_plans p ON p.id = sub_i.plan_id AND p.library_id = sub_i.library_id AND p.deleted_at IS NULL
          WHERE sub_i.library_id = m.library_id AND sub_i.member_id = m.id AND sub_i.deleted_at IS NULL
          ORDER BY sub_i.created_at DESC LIMIT 1
       ) sub ON true
       LEFT JOIN LATERAL (
         SELECT ic.id AS card_id, ic.card_number, ic.print_count
           FROM public.manager_member_id_cards ic
          WHERE ic.library_id = m.library_id AND ic.member_id = m.id AND ic.deleted_at IS NULL
          ORDER BY ic.created_at DESC LIMIT 1
       ) idc ON true
      WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClause}
      ORDER BY m.name ASC LIMIT 300`,
      params,
    );
  }

  async getCandidateById(manager: EntityManager, libraryId: string, memberId: string) {
    const rows = (await manager.query(
      `SELECT m.id, m.member_code AS "smartId", m.name, COALESCE(NULLIF(TRIM(m.phone), ''), '0000000') AS phone, m.status,
              COALESCE(m.join_date::text, TO_CHAR(m.created_at, 'YYYY-MM-DD')) AS joined, m.expiry_date::text AS "expiryDate",
              m.department AS college, COALESCE(sh.name, 'Unassigned') AS shift,
              COALESCE(s.seat_code, 'Unassigned') AS seat, lk.locker_code AS locker,
              COALESCE(b.name, 'Library Branch') AS branch,
              bs.wifi_ssid AS "wifiSsid", bs.wifi_password AS "wifiPassword",
              bs.support_phone AS "helpdeskPhone", m.parent_phone AS "emergencyPhone",
              COALESCE(sub.plan_name, m.category, 'Monthly') AS plan,
              COALESCE(sub.due_minor, 0)::int AS "dueMinor", COALESCE(sub.currency, 'INR') AS currency,
              idc.card_id AS "cardId", idc.card_number AS "cardNumber", COALESCE(idc.print_count, 0)::int AS "printCount"
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_branch_settings bs ON bs.branch_id = m.branch_id AND bs.library_id = m.library_id AND bs.deleted_at IS NULL
         LEFT JOIN LATERAL (
           SELECT COALESCE(p.name, 'Monthly') AS plan_name, sub_i.due_amount_minor AS due_minor, sub_i.currency
             FROM public.manager_member_subscriptions sub_i
             LEFT JOIN public.admin_membership_plans p ON p.id = sub_i.plan_id AND p.library_id = sub_i.library_id AND p.deleted_at IS NULL
            WHERE sub_i.library_id = m.library_id AND sub_i.member_id = m.id AND sub_i.deleted_at IS NULL
            ORDER BY sub_i.created_at DESC LIMIT 1
         ) sub ON true
         LEFT JOIN LATERAL (
           SELECT ic.id AS card_id, ic.card_number, ic.print_count
             FROM public.manager_member_id_cards ic
            WHERE ic.library_id = m.library_id AND ic.member_id = m.id AND ic.deleted_at IS NULL
            ORDER BY ic.created_at DESC LIMIT 1
         ) idc ON true
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL LIMIT 1`,
      [libraryId, memberId],
    )) as unknown[];
    if (!rows[0]) throw new ManagerMembersIdCardNotFoundException('Member ID card profile not found');
    return rows[0];
  }
}
