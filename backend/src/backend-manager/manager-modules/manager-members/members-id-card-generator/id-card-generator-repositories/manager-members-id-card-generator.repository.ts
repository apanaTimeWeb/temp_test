// RESPONSIBILITY: Transactional SQL write repository for member ID card generation, revocation, and print tracking.
// FLOW: ManagerMembersIdCardGeneratorService -> ManagerMembersIdCardGeneratorRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_ID_CARD_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import {
  ManagerMembersIdCardConflictException,
  ManagerMembersIdCardForbiddenException,
  ManagerMembersIdCardNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';
import { recordIdCardAudit } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-audit.helper.js';
import { ManagerMembersIdCardGeneratorReadRepository } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-read.repository.js';
import { buildBoundedCardNumber } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator-guard.helper.js';
import { buildSignedIdCardQrPayload } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator-qr.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type { ManagerIdCardActorContext } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

/** [Scope: TENANT_DB] manager-members-id-card-generator.repository implementation. */
@Injectable()
export class ManagerMembersIdCardGeneratorRepository extends ManagerMembersIdCardGeneratorReadRepository {
  async generateCard(
    manager: EntityManager,
    libraryId: string,
    input: { readonly memberId: string; readonly templateCode: string; readonly businessDate: string },
    actor: ManagerIdCardActorContext = {},
  ): Promise<ManagerMemberIdCardDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, member_code, status::text AS status, expiry_date::text AS expiry_date
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; member_code: string | null; status?: string; expiry_date: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerMembersIdCardNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersIdCardForbiddenException('Cross-branch access denied');
    }
    if (String(member.status ?? '').toUpperCase() !== 'ACTIVE') {
      throw new ManagerMembersIdCardConflictException(`Cannot issue ID card for ${String(member.status ?? 'inactive').toUpperCase()} member`);
    }
    if (member.expiry_date && member.expiry_date.slice(0, 10) < input.businessDate) {
      throw new ManagerMembersIdCardConflictException('Cannot issue ID card for an expired membership');
    }

    // Revoke any previously active card for this member before reissuing a new one.
    await manager.query(
      `UPDATE public.manager_member_id_cards
          SET status = 'REVOKED'::public.manager_member_id_cards_status_enum, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE'::public.manager_member_id_cards_status_enum AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );

    const cardId = randomUUID();
    const cardNumber = buildBoundedCardNumber(member.member_code, member.id);
    const smartId = member.member_code ?? member.id.slice(0, 8).toUpperCase();
    const qrPayload = buildSignedIdCardQrPayload({ cardId, cardNumber, smartId, issuedDate: input.businessDate });

    await manager.query(
      `INSERT INTO public.manager_member_id_cards (
         id, library_id, branch_id, member_id, card_number, qr_payload,
         template_code, issued_date, expiry_date, print_count, status
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6,
         $7, $8::date, $9::date, 0, 'ACTIVE'::public.manager_member_id_cards_status_enum
       )`,
      [cardId, libraryId, member.branch_id, member.id, cardNumber, qrPayload, input.templateCode, input.businessDate, member.expiry_date],
    );

    await recordIdCardAudit(manager, {
      actor, libraryId, resourceId: cardId, operation: 'ID_CARD_GENERATED',
      detail: 'Member ID card generated',
      newValue: { branchId: member.branch_id, memberId: member.id, cardNumber, templateCode: input.templateCode, issuedDate: input.businessDate },
      outboxEvent: {
        eventType: MANAGER_ID_CARD_EVENTS.GENERATED, aggregateId: cardId,
        payload: { cardId, branchId: member.branch_id, memberId: member.id, templateCode: input.templateCode, issuedDate: input.businessDate },
      },
    });

    const card = await this.getCardById(manager, libraryId, cardId);
    const wifiPassword = await this.getAuthorizedCardWifiPassword(manager, libraryId, member.branch_id, member.id);
    return wifiPassword ? { ...card, wifiPassword } : card;
  }

  async recordPrint(
    manager: EntityManager,
    libraryId: string,
    cardId: string,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ManagerMemberIdCardDomain> {
    const existing = (await manager.query(
      `SELECT c.id, c.branch_id, c.print_count, c.status::text AS status,
              m.status::text AS member_status, m.expiry_date::text AS member_expiry_date
         FROM public.manager_member_id_cards c
         LEFT JOIN public.admin_members m
           ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
        WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND c.deleted_at IS NULL
        FOR UPDATE OF c`,
      [libraryId, cardId],
    )) as Array<{ id: string; branch_id: string; print_count: number; status?: string; member_status?: string | null; member_expiry_date?: string | null }>;

    const row = existing[0];
    if (!row) throw new ManagerMembersIdCardNotFoundException('ID card not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersIdCardForbiddenException('Cross-branch access denied');
    }
    if (row.status && String(row.status).toUpperCase() !== 'ACTIVE') {
      throw new ManagerMembersIdCardConflictException(`Cannot print a ${String(row.status).toUpperCase()} ID card`);
    }
    const memberStatus = String(row.member_status ?? '').toUpperCase();
    if (!memberStatus || memberStatus !== 'ACTIVE') {
      throw new ManagerMembersIdCardConflictException(`Cannot print ID card for ${memberStatus || 'INACTIVE'} member`);
    }
    const businessDate = await this.resolveTenantBusinessDate(manager, libraryId);
    if (row.member_expiry_date && row.member_expiry_date.slice(0, 10) < businessDate) {
      throw new ManagerMembersIdCardConflictException('Cannot print ID card for an expired membership');
    }

    await manager.query(
      `UPDATE public.manager_member_id_cards
          SET print_count = print_count + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, row.branch_id, cardId],
    );

    await recordIdCardAudit(manager, {
      actor, libraryId, resourceId: cardId, operation: 'ID_CARD_PRINTED',
      detail: 'Member ID card print count incremented',
      newValue: { branchId: row.branch_id, printCount: Number(row.print_count) + 1 },
      outboxEvent: {
        eventType: MANAGER_ID_CARD_EVENTS.PRINTED, aggregateId: cardId,
        payload: { cardId, branchId: row.branch_id, printCount: Number(row.print_count) + 1 },
      },
    });

    const card = await this.getCardById(manager, libraryId, cardId);
    const wifiPassword = await this.getAuthorizedCardWifiPassword(manager, libraryId, row.branch_id, card.memberId);
    return wifiPassword ? { ...card, wifiPassword } : card;
  }
}
