// RESPONSIBILITY: Branch-scoped read SQL base repository for ID cards, candidates, and tenant date.
// FLOW: ManagerMembersIdCardGeneratorRepository -> ManagerMembersIdCardGeneratorReadRepository -> PostgreSQL

import { MANAGER_ID_CARD_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import {
  ManagerMembersIdCardForbiddenException,
  ManagerMembersIdCardNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';
import { ManagerMembersIdCardGeneratorMapper } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator.mapper.js';
import {
  CANDIDATE_JOINS_SQL,
  CANDIDATE_SELECT_SQL,
  CANDIDATE_SELECT_WITH_WIFI_SQL,
  ID_CARD_JOINS_SQL,
  ID_CARD_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type {
  ManagerIdCardActorContext,
  ManagerIdCardCandidateDto,
  ManagerIdCardCandidateSqlRow,
  ManagerIdCardListFilters,
  ManagerIdCardSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

export abstract class ManagerMembersIdCardGeneratorReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async listBranchShifts(manager: EntityManager, libraryId: string, branchId?: string): Promise<Array<{ id: string; name: string; startTime: string; endTime: string }>> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    return (await manager.query(
      `SELECT id::text AS id, name, COALESCE(start_time::text, '') AS "startTime", COALESCE(end_time::text, '') AS "endTime"
         FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchId ? ' AND branch_id = $2::uuid' : ''}
        ORDER BY start_time ASC, name ASC LIMIT 100`,
      params,
    )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  async listIdCards(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerIdCardListFilters,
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
    const limit = Math.min(MANAGER_ID_CARD_LIMITS.LIST_LIMIT_MAX, Math.max(1, Number(filters.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.manager_member_id_cards c WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const rows = (await manager.query(
      `SELECT ${ID_CARD_SELECT_SQL} ${ID_CARD_JOINS_SQL}
        WHERE ${where}
        ORDER BY c.issued_date DESC, c.created_at DESC, c.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerIdCardSqlRow[];
    return { items: rows.map((r) => ManagerMembersIdCardGeneratorMapper.toCardDomain(r)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  protected async getAuthorizedCardWifiPassword(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    memberId: string,
  ): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT CASE WHEN m.status = 'ACTIVE'::public.admin_members_status_enum
                    AND (m.expiry_date IS NULL OR m.expiry_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date)
                   THEN bs.wifi_password ELSE NULL END AS "wifiPassword"
         FROM public.admin_members m
         LEFT JOIN public.libraries l ON l.id = m.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.admin_branch_settings bs
           ON bs.branch_id = m.branch_id AND bs.library_id = m.library_id AND bs.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId, memberId],
    )) as Array<{ wifiPassword?: string | null }>;
    const raw = rows[0]?.wifiPassword;
    return typeof raw === 'string' && raw.trim().length > 0 ? raw : null;
  }

  protected async getCardById(
    manager: EntityManager,
    libraryId: string,
    cardId: string,
  ): Promise<ManagerMemberIdCardDomain> {
    const rows = (await manager.query(
      `SELECT ${ID_CARD_SELECT_SQL} ${ID_CARD_JOINS_SQL}
        WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND c.deleted_at IS NULL LIMIT 1`,
      [libraryId, cardId],
    )) as ManagerIdCardSqlRow[];
    if (!rows[0]) throw new ManagerMembersIdCardNotFoundException('ID card not found');
    return ManagerMembersIdCardGeneratorMapper.toCardDomain(rows[0]);
  }

  async listCandidates(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    opts?: { page?: number; limit?: number },
  ): Promise<{ items: ManagerIdCardCandidateDto[]; total: number; page: number; limit: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    const limit = Math.min(MANAGER_ID_CARD_LIMITS.LIST_LIMIT_MAX, Math.max(1, Number(opts?.limit ?? MANAGER_ID_CARD_LIMITS.LIST_LIMIT_MAX)));
    const page = Math.max(1, Number(opts?.page ?? 1));
    const offset = (page - 1) * limit;
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_members m
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClause}`,
      baseParams,
    )) as Array<{ total: number | string }>;
    const rowParams = [...baseParams, limit, offset];
    const rows = (await manager.query(
      `SELECT ${CANDIDATE_SELECT_SQL} ${CANDIDATE_JOINS_SQL}
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClause}
        ORDER BY m.name ASC, m.id ASC LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerIdCardCandidateSqlRow[];
    return {
      items: rows.map((r) => ManagerMembersIdCardGeneratorMapper.toCandidateDto(r)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  async getCandidateById(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ManagerIdCardCandidateDto> {
    const rows = (await manager.query(
      `SELECT ${CANDIDATE_SELECT_WITH_WIFI_SQL} ${CANDIDATE_JOINS_SQL}
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL LIMIT 1`,
      [libraryId, memberId],
    )) as ManagerIdCardCandidateSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerMembersIdCardNotFoundException('Member ID card profile not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerMembersIdCardForbiddenException('Cross-branch access denied');
    }
    return ManagerMembersIdCardGeneratorMapper.toCandidateDto(row);
  }
}
