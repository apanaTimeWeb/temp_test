// RESPONSIBILITY: Service orchestrating trust score reads, bounded formula-safe CSV export, and detail lookup.
// FLOW: ManagerFinanceTrustScoresQueryController -> ManagerFinanceTrustScoresService -> Repository -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_TRUST_SCORES_LIMITS,
  MANAGER_TRUST_SCORES_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import {
  ManagerFinanceTrustScoresNotFoundException,
  ManagerFinanceTrustScoresValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';
import { ManagerFinanceTrustScoresRepository } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.js';
import {
  assertTrustDb,
  assertTrustUuid,
  escapeTrustCsvCell,
  normalizeTrustBadgeFilter,
  resolveScopedTrustBranch,
  resolveTrustRequestId,
  runTrustOp,
  sanitizeTrustText,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores-guard.helper.js';
import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type { ManagerTrustScoresQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-dto/manager-finance-trust-scores.dto.js';
import type { ManagerTrustScoreActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-types/manager-finance-trust-scores.types.js';

@Injectable()
export class ManagerFinanceTrustScoresService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceTrustScoresRepository,
  ) {}

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor: ManagerTrustScoreActorContext = {}): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = assertTrustUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedTrustBranch(branchId, actor);
    const ds = assertTrustDb(this.dataSource);
    return runTrustOp(async () => ({ success: true, message: MANAGER_TRUST_SCORES_MESSAGES.TRUST_SCORES_LISTED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, scopedBranchId), requestId: resolveTrustRequestId(actor), statusCode: HttpStatus.OK }));
  }

  /** Lists member trust scores within tenant and branch scope with canonical PaginationMeta. */
  async listTrustScores(
    libraryId: string | undefined,
    query: ManagerTrustScoresQueryDto,
    actor: ManagerTrustScoreActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain[]>> {
    const validLibraryId = assertTrustUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedTrustBranch(query.branchId, actor);
    const badge = normalizeTrustBadgeFilter(query.badge);
    const ds = assertTrustDb(this.dataSource);
    return runTrustOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceTrustScoresNotFoundException('Branch not found');
      }
      const res = await this.repository.listTrustScores(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        badge,
        shift: sanitizeTrustText(query.shift, MANAGER_TRUST_SCORES_LIMITS.SHIFT_MAX),
        search: sanitizeTrustText(query.search, MANAGER_TRUST_SCORES_LIMITS.SEARCH_MAX),
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_TRUST_SCORES_MESSAGES.TRUST_SCORES_LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveTrustRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Exports bounded multi-page formula-safe CSV using tenant library business date. */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerTrustScoresQueryDto,
    actor: ManagerTrustScoreActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertTrustUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedTrustBranch(query.branchId, actor);
    const badge = normalizeTrustBadgeFilter(query.badge);
    const shift = sanitizeTrustText(query.shift, MANAGER_TRUST_SCORES_LIMITS.SHIFT_MAX);
    const search = sanitizeTrustText(query.search, MANAGER_TRUST_SCORES_LIMITS.SEARCH_MAX);
    const ds = assertTrustDb(this.dataSource);
    return runTrustOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceTrustScoresNotFoundException('Branch not found');
      }
      const businessDate = await this.repository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceTrustScoreDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_TRUST_SCORES_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.repository.listTrustScores(ds.manager, validLibraryId, {
          branchId: scopedBranchId, badge, shift, search, page, limit: MANAGER_TRUST_SCORES_LIMITS.LIST_LIMIT_MAX,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_TRUST_SCORES_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_TRUST_SCORES_LIMITS.EXPORT_MAX_ROWS);
      const header = ['Smart ID', 'Name', 'Phone', 'Shift', 'Trust Score', 'Total Promises', 'Times Changed', 'Fulfilled', 'Badge'].join(',');
      const lines = rows.map((r) => [
        escapeTrustCsvCell(r.smartId), escapeTrustCsvCell(r.studentName), escapeTrustCsvCell(r.phone ?? ''),
        escapeTrustCsvCell(r.shift ?? 'Full Day'), String(r.trustScore), String(r.totalPromises),
        String(r.timesChanged), String(r.fulfilledCount), escapeTrustCsvCell(r.badge),
      ].join(','));
      return {
        success: true,
        message: MANAGER_TRUST_SCORES_MESSAGES.TRUST_SCORES_EXPORTED,
        data: { filename: `manager-trust-scores-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveTrustRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Fetches a single member trust score by validated smartId or member UUID within tenant and branch scope. */
  async getBySmartId(
    libraryId: string | undefined,
    smartId: string,
    actor: ManagerTrustScoreActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain>> {
    const validLibraryId = assertTrustUuid(libraryId, 'libraryId');
    const cleanSmartId = sanitizeTrustText(smartId, MANAGER_TRUST_SCORES_LIMITS.SMART_ID_MAX);
    if (!cleanSmartId || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(cleanSmartId)) {
      throw new ManagerFinanceTrustScoresValidationException('Valid smartId (alphanumeric, -, _, 1-64 chars) is required');
    }
    const scopedActor: ManagerTrustScoreActorContext = { ...actor, actorBranchId: resolveScopedTrustBranch(undefined, actor) };
    const ds = assertTrustDb(this.dataSource);
    return runTrustOp(async () => ({
      success: true,
      message: MANAGER_TRUST_SCORES_MESSAGES.TRUST_SCORE_LOADED,
      data: await this.repository.getBySmartIdOrMemberId(ds.manager, validLibraryId, cleanSmartId, scopedActor),
      requestId: resolveTrustRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }
}
