// RESPONSIBILITY: Service orchestrating auto-suspend policies, execution, and restores with actor auth, locks, audit & outbox.
// FLOW: controllers -> AdminFinanceAutoSuspendService -> DataSource | AdminFinanceAutoSuspendRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_FINANCE_AUTO_SUSPEND_EVENT_SCHEMA_VERSION,
  ADMIN_FINANCE_AUTO_SUSPEND_EVENTS,
  ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES,
  ADMIN_FINANCE_AUTO_SUSPEND_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import {
  AdminFinanceAutoSuspendConflictException,
  AdminFinanceAutoSuspendDatabaseUnavailableException,
  AdminFinanceAutoSuspendNotFoundException,
  AdminFinanceAutoSuspendTransactionFailedException,
  AdminFinanceAutoSuspendUnauthorizedException,
  AdminFinanceAutoSuspendValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import type {
  AutoSuspendActorContext,
  SuspendedMemberItem,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

@Injectable()
export class AdminFinanceAutoSuspendService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceAutoSuspendRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_FINANCE_AUTO_SUSPEND_UUID_REGEX.test(t)) {
      throw new AdminFinanceAutoSuspendValidationException(`Valid ${field} UUID is required`, [{ field, message: `${field} must be a valid UUID` }]);
    }
    return t;
  }

  private assertActor(actor?: AutoSuspendActorContext): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_FINANCE_AUTO_SUSPEND_UUID_REGEX.test(actorId)) {
      throw new AdminFinanceAutoSuspendUnauthorizedException('Verified actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceAutoSuspendDatabaseUnavailableException();
    return this.dataSource;
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    if (code === '23505') throw new AdminFinanceAutoSuspendConflictException('Auto-suspend rule conflict for this branch');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminFinanceAutoSuspendValidationException('Invalid input value for auto-suspend operation');
    }
    throw new AdminFinanceAutoSuspendTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    manager: EntityManager,
    params: {
      libraryId: string;
      actorId: string;
      actorRole: string;
      operation: string;
      resourceId: string;
      requestId: string;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown> | null;
    },
  ): Promise<void> {
    await this.repository.recordAuditLog(manager, params);
    await this.repository.recordOutboxEvent(manager, {
      eventType: params.operation,
      aggregateId: params.resourceId,
      payload: { schemaVersion: ADMIN_FINANCE_AUTO_SUSPEND_EVENT_SCHEMA_VERSION, libraryId: params.libraryId, actorId: params.actorId, requestId: params.requestId, resourceId: params.resourceId, oldValue: params.oldValue, newValue: params.newValue },
    });
  }

  async listRules(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, safePage, safeLimit);
      return { success: true, message: ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES.RULES_LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async upsertRule(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AutoSuspendActorContext,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const verifiedActor = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceAutoSuspendValidationException('Invalid auto-suspend payload');
    const dto = plainToInstance(AdminFinanceAutoSuspendUpsertDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminFinanceAutoSuspendValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }

    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const existingRows = (await manager.query(
          `SELECT enabled, overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, send_whatsapp_warning
             FROM public.admin_auto_suspend_rules
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
          [validLibraryId, dto.branchId.toLowerCase()],
        )) as Array<{ enabled?: boolean; overdue_grace_days?: number; max_consecutive_absent_days?: number; release_seat_on_suspend?: boolean; send_whatsapp_warning?: boolean }>;
        const prev = existingRows[0];
        if (dto.overdueGraceDays !== undefined && dto.feeOverdueThresholdDays !== undefined && dto.overdueGraceDays !== dto.feeOverdueThresholdDays) {
          throw new AdminFinanceAutoSuspendValidationException('Conflicting overdueGraceDays and feeOverdueThresholdDays values');
        }
        if (dto.maxConsecutiveAbsentDays !== undefined && dto.absenteeThresholdDays !== undefined && dto.maxConsecutiveAbsentDays !== dto.absenteeThresholdDays) {
          throw new AdminFinanceAutoSuspendValidationException('Conflicting maxConsecutiveAbsentDays and absenteeThresholdDays values');
        }
        if (dto.releaseSeatOnSuspend !== undefined && dto.autoReleaseSeat !== undefined && dto.releaseSeatOnSuspend !== dto.autoReleaseSeat) {
          throw new AdminFinanceAutoSuspendValidationException('Conflicting releaseSeatOnSuspend and autoReleaseSeat values');
        }
        const saved = await this.repository.upsertRule(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          enabled: dto.enabled ?? prev?.enabled ?? true,
          overdueGraceDays: dto.overdueGraceDays ?? dto.feeOverdueThresholdDays ?? prev?.overdue_grace_days ?? 7,
          maxConsecutiveAbsentDays: dto.maxConsecutiveAbsentDays ?? dto.absenteeThresholdDays ?? prev?.max_consecutive_absent_days ?? 14,
          releaseSeatOnSuspend: dto.releaseSeatOnSuspend ?? dto.autoReleaseSeat ?? prev?.release_seat_on_suspend ?? false,
          sendWhatsappWarning: dto.sendWhatsappWarning ?? prev?.send_whatsapp_warning ?? false,
        });
        if (!saved) throw new AdminFinanceAutoSuspendNotFoundException('Branch not found for this library');
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.RULE_UPDATED, resourceId: saved.id, requestId, oldValue: prev ? { enabled: prev.enabled, overdueGraceDays: prev.overdue_grace_days, maxConsecutiveAbsentDays: prev.max_consecutive_absent_days, releaseSeatOnSuspend: prev.release_seat_on_suspend, sendWhatsappWarning: prev.send_whatsapp_warning } : null, newValue: { branchId: saved.branchId, enabled: saved.enabled, overdueGraceDays: saved.overdueGraceDays, maxConsecutiveAbsentDays: saved.maxConsecutiveAbsentDays, releaseSeatOnSuspend: saved.releaseSeatOnSuspend, sendWhatsappWarning: saved.sendWhatsappWarning } });
        return {
          success: true,
          message: ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES.RULE_UPDATED,
          data: { ...saved, absenteeThresholdDays: saved.maxConsecutiveAbsentDays, feeOverdueThresholdDays: saved.overdueGraceDays, autoReleaseSeat: saved.releaseSeatOnSuspend } as typeof saved,
          requestId,
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async executeRun(
    libraryId: string | undefined,
    branchId: string,
    actor?: AutoSuspendActorContext,
  ): Promise<ApiSuccess<{ suspendedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    const verifiedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const exists = await this.repository.branchBelongsToLibrary(manager, validLibraryId, validBranchId);
        if (!exists) throw new AdminFinanceAutoSuspendNotFoundException('Branch not found for this library');
        const ruleRows = await this.repository.listByLibraryId(manager, validLibraryId, validBranchId, 1, 1);
        const activeRule = ruleRows.items[0];
        if (!activeRule || !activeRule.enabled) {
          throw new AdminFinanceAutoSuspendConflictException('Auto-suspend rule is missing or disabled for this branch');
        }
        const suspendedCount = await this.repository.executeAutoSuspend(manager, validLibraryId, validBranchId);
        await this.writeAuditAndOutbox(manager, {
          libraryId: validLibraryId,
          ...verifiedActor,
          operation: ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.EXECUTED,
          resourceId: validBranchId,
          requestId,
          oldValue: { ruleEnabled: activeRule.enabled, overdueGraceDays: activeRule.overdueGraceDays, maxConsecutiveAbsentDays: activeRule.maxConsecutiveAbsentDays, releaseSeatOnSuspend: activeRule.releaseSeatOnSuspend },
          newValue: { branchId: validBranchId, suspendedCount },
        });
        return { success: true, message: ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES.EXECUTED, data: { suspendedCount }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async listSuspendedMembers(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
  ): Promise<ApiSuccess<SuspendedMemberItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), limit: limit ?? 50 });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listSuspendedMembers(ds.manager, validLibraryId, validBranchId, safePage, safeLimit);
      return { success: true, message: ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES.MEMBERS_LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async restoreMember(
    libraryId: string | undefined,
    memberId: string,
    branchId?: string,
    actor?: AutoSuspendActorContext,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const verifiedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findMemberForRestore(manager, validLibraryId, validMemberId, validBranchId);
        if (!existing) throw new AdminFinanceAutoSuspendNotFoundException('Member not found for this library');
        if (existing.status !== 'SUSPENDED') {
          throw new AdminFinanceAutoSuspendConflictException(`Only SUSPENDED members can be restored (current status: ${existing.status})`);
        }
        const restored = await this.repository.restoreSuspendedMember(manager, validLibraryId, validMemberId, validBranchId);
        if (!restored) throw new AdminFinanceAutoSuspendConflictException('Member status changed concurrently; please retry');
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.MEMBER_RESTORED, resourceId: restored.id, requestId, oldValue: { status: existing.status, branchId: existing.branchId }, newValue: { status: restored.status, branchId: existing.branchId } });
        return { success: true, message: ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES.MEMBER_RESTORED, data: restored, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
