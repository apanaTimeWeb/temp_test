// RESPONSIBILITY: Service orchestrating tenant/branch-scoped auto-suspend queue reads, bounded CSV export, suspend, and reinstate.
// FLOW: controllers -> ManagerFinanceAutoSuspendService -> DataSource | read/write repositories

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_AUTO_SUSPEND_LIMITS,
  MANAGER_AUTO_SUSPEND_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { ManagerFinanceAutoSuspendForbiddenException } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';
import { checkAutoSuspendKioskAccess } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-kiosk.helper.js';
import { ManagerFinanceAutoSuspendReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-read.repository.js';
import { ManagerFinanceAutoSuspendRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.js';
import {
  assertAutoSuspendDb,
  assertAutoSuspendUuid,
  escapeAutoSuspendCsvCell,
  normalizeAutoSuspendStatus,
  resolveAutoSuspendRequestId,
  resolveScopedAutoSuspendBranch,
  runAutoSuspendOp,
  sanitizeAutoSuspendText,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend-guard.helper.js';
import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceAutoSuspendItemDomain,
  ManagerFinanceAutoSuspendKioskCheckResultDomain,
  ManagerFinanceAutoSuspendListPayloadDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type {
  ManagerAutoSuspendActionDto,
  ManagerAutoSuspendKioskCheckDto,
  ManagerAutoSuspendQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import type {
  ManagerAutoSuspendActorContext,
  ManagerAutoSuspendCsvResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

@Injectable()
export class ManagerFinanceAutoSuspendService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceAutoSuspendRepository,
    private readonly readRepository: ManagerFinanceAutoSuspendReadRepository,
  ) {}

  private async ensureBranchAccess(manager: EntityManager, libraryId: string, branchId?: string): Promise<void> {
    if (!branchId) return;
    const owned = await this.readRepository.branchBelongsToLibrary(manager, libraryId, branchId);
    if (!owned) {
      throw new ManagerFinanceAutoSuspendForbiddenException('Branch does not belong to this library');
    }
  }

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor: ManagerAutoSuspendActorContext = {}): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAutoSuspendBranch(branchId, actor);
    const ds = assertAutoSuspendDb(this.dataSource);
    return runAutoSuspendOp(async () => ({ success: true, message: MANAGER_AUTO_SUSPEND_MESSAGES.LISTED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, scopedBranchId), requestId: resolveAutoSuspendRequestId(actor), statusCode: HttpStatus.OK }));
  }

  async listQueue(
    libraryId: string | undefined,
    query: ManagerAutoSuspendQueryDto,
    actor: ManagerAutoSuspendActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendListPayloadDomain>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAutoSuspendBranch(query.branchId, actor);
    const status = normalizeAutoSuspendStatus(query.status);
    const search = sanitizeAutoSuspendText(query.search, MANAGER_AUTO_SUSPEND_LIMITS.SEARCH_MAX);
    const ds = assertAutoSuspendDb(this.dataSource);

    return runAutoSuspendOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const [queueRes, config] = await Promise.all([
        this.readRepository.listQueue(ds.manager, validLibraryId, {
          branchId: scopedBranchId,
          status,
          search,
          businessDate,
          page: query.page,
          limit: query.limit,
        }),
        this.readRepository.getSummaryConfig(ds.manager, validLibraryId, businessDate, scopedBranchId),
      ]);
      return {
        success: true,
        message: MANAGER_AUTO_SUSPEND_MESSAGES.LISTED,
        data: { items: queueRes.items, config },
        meta: buildPaginationMeta(queueRes.total, queueRes.page, queueRes.limit),
        requestId: resolveAutoSuspendRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAutoSuspendQueryDto,
    actor: ManagerAutoSuspendActorContext = {},
  ): Promise<ApiSuccess<ManagerAutoSuspendCsvResult>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAutoSuspendBranch(query.branchId, actor);
    const status = normalizeAutoSuspendStatus(query.status);
    const search = sanitizeAutoSuspendText(query.search, MANAGER_AUTO_SUSPEND_LIMITS.SEARCH_MAX);
    const ds = assertAutoSuspendDb(this.dataSource);

    return runAutoSuspendOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceAutoSuspendItemDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_AUTO_SUSPEND_LIMITS.CSV_MAX_ROWS) {
        const res = await this.readRepository.listQueue(ds.manager, validLibraryId, {
          branchId: scopedBranchId,
          status,
          search,
          businessDate,
          page,
          limit: MANAGER_AUTO_SUSPEND_LIMITS.CSV_PAGE_SIZE,
        });
        collected.push(...res.items);
        if (collected.length >= res.total || res.items.length === 0) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_AUTO_SUSPEND_LIMITS.CSV_MAX_ROWS);
      const toMajor = (minor: number | bigint, currency = 'INR') => {
        const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(Number(minor) || 0));
        const factor = 10n ** BigInt(digits);
        const abs = val < 0n ? -val : val;
        return digits === 0 ? `${val < 0n ? '-' : ''}${abs}` : `${val < 0n ? '-' : ''}${abs / factor}.${String(abs % factor).padStart(digits, '0')}`;
      };
      const header = ['Smart ID', 'Name', 'Phone', 'Seat', 'Status', 'Due Fee', 'Currency', 'Absent Days', 'Reason'].join(',');
      const lines = rows.map((r) => {
        const cur = (r as { currency?: string | null }).currency ?? 'INR';
        return [
          escapeAutoSuspendCsvCell(r.smartId),
          escapeAutoSuspendCsvCell(r.studentName),
          escapeAutoSuspendCsvCell(r.phone),
          escapeAutoSuspendCsvCell(r.seatCode ?? ''),
          escapeAutoSuspendCsvCell(r.status),
          toMajor(r.dueFeeMinor, cur),
          escapeAutoSuspendCsvCell(cur),
          String(r.consecutiveAbsentDays),
          escapeAutoSuspendCsvCell(r.reason),
        ].join(',');
      });
      return {
        success: true,
        message: MANAGER_AUTO_SUSPEND_MESSAGES.EXPORTED,
        data: { filename: `manager-auto-suspend-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveAutoSuspendRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async suspendMember(
    libraryId: string | undefined,
    id: string,
    dto: ManagerAutoSuspendActionDto = {},
    actor: ManagerAutoSuspendActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const validId = assertAutoSuspendUuid(id, 'id');
    const reason = sanitizeAutoSuspendText(dto.reason, MANAGER_AUTO_SUSPEND_LIMITS.REASON_MAX);
    const ds = assertAutoSuspendDb(this.dataSource);

    return runAutoSuspendOp(async () => {
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      return {
        success: true,
        message: MANAGER_AUTO_SUSPEND_MESSAGES.SUSPENDED,
        data: await ds.transaction((em) =>
          this.repository.suspendMember(em, validLibraryId, validId, businessDate, reason, actor),
        ),
        requestId: resolveAutoSuspendRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async reinstateMember(
    libraryId: string | undefined,
    id: string,
    dto: ManagerAutoSuspendActionDto = {},
    actor: ManagerAutoSuspendActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const validId = assertAutoSuspendUuid(id, 'id');
    const reason = sanitizeAutoSuspendText(dto.reason, MANAGER_AUTO_SUSPEND_LIMITS.REASON_MAX);
    const ds = assertAutoSuspendDb(this.dataSource);

    return runAutoSuspendOp(async () => {
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      return {
        success: true,
        message: MANAGER_AUTO_SUSPEND_MESSAGES.REINSTATED,
        data: await ds.transaction((em) =>
          this.repository.reinstateMember(em, validLibraryId, validId, businessDate, reason, actor),
        ),
        requestId: resolveAutoSuspendRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async checkKioskAccess(
    libraryId: string | undefined,
    dto: ManagerAutoSuspendKioskCheckDto,
    actor: ManagerAutoSuspendActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendKioskCheckResultDomain>> {
    const validLibraryId = assertAutoSuspendUuid(libraryId, 'libraryId');
    const validMemberId = assertAutoSuspendUuid(dto.memberId, 'memberId');
    const actorBranchId = actor.actorBranchId ? assertAutoSuspendUuid(actor.actorBranchId, 'actorBranchId') : undefined;
    const ds = assertAutoSuspendDb(this.dataSource);

    return runAutoSuspendOp(async () => {
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const data = await checkAutoSuspendKioskAccess(ds.manager, validLibraryId, validMemberId, businessDate, actorBranchId);
      return {
        success: true,
        message: 'KIOSK_CHECK_COMPLETED',
        data,
        requestId: resolveAutoSuspendRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
