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
    filters: { branchId?: string; memberId?: string },
  ): Promise<ManagerMemberIdCardDomain[]> {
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

    const rows = (await manager.query(
      `SELECT
        c.id, c.branch_id, c.member_id, m.name AS member_name, m.member_code, m.phone,
        sh.name AS shift_name, s.seat_code,
        c.card_number, c.qr_payload, c.template_code, c.issued_date::text,
        c.expiry_date::text, c.print_count, c.status
       FROM public.manager_member_id_cards c
       JOIN public.admin_members m ON m.id = c.member_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY c.issued_date DESC, c.created_at DESC`,
      params,
    )) as IdCardRow[];

    return rows.map((r) => this.mapRow(r));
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
    const cardNumber = `CARD-${member.member_code}-${Math.floor(100 + Math.random() * 900)}`;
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

    const cards = await this.listIdCards(manager, libraryId, { memberId: member.id });
    const created = cards.find((c) => c.id === cardId);
    if (!created) throw new ManagerMembersIdCardNotFoundException('Generated ID card not found');
    return created;
  }

  async recordPrint(
    manager: EntityManager,
    libraryId: string,
    cardId: string,
  ): Promise<ManagerMemberIdCardDomain> {
    const updatedRaw = await manager.query(
      `UPDATE public.manager_member_id_cards
          SET print_count = print_count + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING member_id`,
      [libraryId, cardId],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ member_id: string }>;

    if (!updated[0]) throw new ManagerMembersIdCardNotFoundException('ID card not found');
    const cards = await this.listIdCards(manager, libraryId, { memberId: updated[0].member_id });
    const card = cards.find((c) => c.id === cardId);
    if (!card) throw new ManagerMembersIdCardNotFoundException('ID card not found');
    return card;
  }
}
