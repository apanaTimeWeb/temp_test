// RESPONSIBILITY: Service orchestrating admin security policies, fraud alerts, sessions, failed logins, users, events, audit, and outbox.
// FLOW: controllers -> AdminSettingsSecurityService -> repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ADMIN_SETTINGS_SECURITY_EVENTS } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security-events.constants.js';
import { ADMIN_SETTINGS_SECURITY_MESSAGES, ADMIN_SETTINGS_SECURITY_UUID_RE } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import { AdminSettingsSecurityEventsQueryDto, AdminSettingsSecurityListQueryDto, AdminSettingsSecurityPolicyUpsertDto, AdminSettingsSecurityUpdateUserStatusDto } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import { AdminSettingsSecurityConflictException, AdminSettingsSecurityDatabaseUnavailableException, AdminSettingsSecurityNotFoundException, AdminSettingsSecurityTransactionFailedException, AdminSettingsSecurityUnauthorizedException, AdminSettingsSecurityValidationException } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { extractSecurityPgErrorCode } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-event.mapper.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecuritySessionReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-read.repository.js';
import { AdminSettingsSecuritySessionWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-write.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSettingsSecurityEventDomain, AdminSettingsSecurityFailedLoginDomain, AdminSettingsSecurityFraudAlertDomain, AdminSettingsSecurityManagedUserDomain, AdminSettingsSecurityPolicyDomain, AdminSettingsSecuritySessionDomain } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type { AdminSettingsSecurityActor } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

interface MutationRecordParams {
  libraryId: string;
  actor: { actorId: string; actorRole: string };
  eventType: string;
  operation: string;
  resourceType: string;
  resourceId: string;
  aggregateId: string;
  requestId: string;
  reason?: string | null;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  payload: Record<string, unknown>;
}

@Injectable()
export class AdminSettingsSecurityService {
  private readonly logger = new Logger(AdminSettingsSecurityService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsSecurityReadRepository,
    private readonly writeRepository: AdminSettingsSecurityWriteRepository,
    private readonly sessionReadRepository: AdminSettingsSecuritySessionReadRepository,
    private readonly sessionWriteRepository: AdminSettingsSecuritySessionWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !ADMIN_SETTINGS_SECURITY_UUID_RE.test(trimmed)) {
      throw new AdminSettingsSecurityValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    }
    return trimmed.toLowerCase();
  }

  private assertActor(actor?: AdminSettingsSecurityActor): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim();
    if (!actorId || !ADMIN_SETTINGS_SECURITY_UUID_RE.test(actorId)) throw new AdminSettingsSecurityUnauthorizedException();
    return { actorId: actorId.toLowerCase(), actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource { if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSettingsSecurityDatabaseUnavailableException(); return this.dataSource; }
  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractSecurityPgErrorCode(err);
    if (code === '23505') throw new AdminSettingsSecurityConflictException('Security record conflict');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSettingsSecurityValidationException('Invalid database input or constraint violation');
    this.logger.error(`SETTINGS_SECURITY_DB_ERROR code=${code || 'NONE'} name=${err instanceof Error ? err.name : 'UnknownError'}`);
    throw new AdminSettingsSecurityTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsSecurityValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminSettingsSecurityValidationException('Validation failed', validationErrors);
  }

  private resolvePage(query?: { page?: number; limit?: number }): { page: number; limit: number; offset: number } {
    try {
      return parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      });
    } catch {
      throw new AdminSettingsSecurityValidationException('Invalid pagination parameters');
    }
  }

  private ok<T>(message: string, data: T, requestId = randomUUID(), meta?: ReturnType<typeof buildPaginationMeta>): ApiSuccess<T> {
    return { success: true, message, data, ...(meta ? { meta } : {}), requestId, statusCode: HttpStatus.OK };
  }

  private async recordMutation(manager: EntityManager, p: MutationRecordParams): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole, operation: p.operation,
      resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId,
      reason: p.reason ?? null, oldValue: p.oldValue ?? null, newValue: p.newValue ?? null,
    });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.aggregateId, payload: p.payload });
  }

  /** Fetches active tenant security policy or default baseline when uninitialized. */
  async getPolicy(libraryId?: string): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    try {
      const existing = await this.readRepository.findPolicyByLibraryId(this.assertDb().manager, validLibraryId);
      const data: AdminSettingsSecurityPolicyDomain = existing ?? {
        id: validLibraryId, libraryId: validLibraryId, mfaRequired: false,
        sessionTimeoutMinutes: 60, maxFailedAttempts: 5, ipAllowlist: [], updatedAt: new Date().toISOString(),
      };
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.POLICY_RETRIEVED, data);
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Upserts tenant security policy atomically with FOR UPDATE lock, audit log, and outbox event. */
  async upsertPolicy(libraryId: string | undefined, rawInput: unknown, actor?: AdminSettingsSecurityActor): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminSettingsSecurityPolicyUpsertDto, rawInput, 'Invalid security policy payload');
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const current = await this.readRepository.findPolicyForUpdate(manager, validLibraryId);
        const saved = await this.writeRepository.upsertPolicy(manager, {
          libraryId: validLibraryId,
          mfaRequired: dto.mfaRequired ?? dto.twoFactorRequired ?? current?.mfaRequired ?? false,
          sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? current?.sessionTimeoutMinutes ?? 60,
          maxFailedAttempts: dto.maxFailedAttempts ?? current?.maxFailedAttempts ?? 5,
          ipAllowlist: Array.from(new Set((dto.ipAllowlist ?? current?.ipAllowlist ?? []).map((ip) => ip.trim()).filter(Boolean))),
        });
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_SECURITY_EVENTS.POLICY_UPDATED,
          operation: 'SECURITY_POLICY_UPDATED', resourceType: 'SECURITY_POLICY', resourceId: validLibraryId, aggregateId: saved.id, requestId,
          reason: `MFA=${saved.mfaRequired ? 'REQUIRED' : 'OPTIONAL'}, Timeout=${saved.sessionTimeoutMinutes}m, MaxAttempts=${saved.maxFailedAttempts}`,
          oldValue: current ? { mfaRequired: current.mfaRequired, sessionTimeoutMinutes: current.sessionTimeoutMinutes, maxFailedAttempts: current.maxFailedAttempts } : null,
          newValue: { mfaRequired: saved.mfaRequired, sessionTimeoutMinutes: saved.sessionTimeoutMinutes, maxFailedAttempts: saved.maxFailedAttempts, ipAllowlistCount: saved.ipAllowlist.length },
          payload: { libraryId: validLibraryId, policyId: saved.id, actorId: verifiedActor.actorId, requestId },
        });
        return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.POLICY_UPDATED, saved, requestId);
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists fraud alerts scoped to tenant and optional branch. */
  async listFraudAlerts(libraryId?: string, branchId?: string, query?: AdminSettingsSecurityListQueryDto): Promise<ApiSuccess<AdminSettingsSecurityFraudAlertDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.resolvePage(query);
    try {
      const { items, total } = await this.readRepository.listFraudAlerts(this.assertDb().manager, validLibraryId, validBranchId, limit, offset);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.FRAUD_ALERTS_LISTED, items, randomUUID(), buildPaginationMeta(total, page, limit));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active tenant user sessions with pagination. */
  async listSessions(libraryId?: string, currentSessionId?: string, query?: AdminSettingsSecurityListQueryDto): Promise<ApiSuccess<AdminSettingsSecuritySessionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    try {
      const { items, total } = await this.sessionReadRepository.listActiveSessions(this.assertDb().manager, validLibraryId, currentSessionId, limit, offset);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.SESSIONS_LISTED, items, randomUUID(), buildPaginationMeta(total, page, limit));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Revokes a specific active tenant session atomically with audit log and outbox event. */
  async revokeSession(libraryId: string | undefined, sessionId: string, actor?: AdminSettingsSecurityActor): Promise<ApiSuccess<{ id: string }>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSessionId = this.assertUuid(sessionId, 'sessionId');
    const requestId = randomUUID();
    try {
      const revoked = await this.assertDb().transaction(async (manager) => {
        const res = await this.sessionWriteRepository.revokeSession(manager, validLibraryId, validSessionId, verifiedActor.actorRole);
        if (!res) throw new AdminSettingsSecurityNotFoundException('Active session not found');
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_SECURITY_EVENTS.SESSION_REVOKED,
          operation: 'SESSION_REVOKED', resourceType: 'USER_SESSION', resourceId: res.id, aggregateId: res.id, requestId,
          reason: 'Single session revoked by administrator',
          payload: { libraryId: validLibraryId, sessionId: res.id, targetUserId: res.userId, actorId: verifiedActor.actorId, requestId },
        });
        return res;
      });
      await this.sessionWriteRepository.invalidateSessionCache?.(revoked.userId, revoked.id);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.SESSION_REVOKED, { id: revoked.id }, requestId);
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Revokes active sessions for the tenant except optional current session atomically with audit/outbox. */
  async revokeOtherSessions(libraryId: string | undefined, exceptSessionId?: string, actor?: AdminSettingsSecurityActor): Promise<ApiSuccess<{ revokedCount: number }>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validExcept = exceptSessionId?.trim() && ADMIN_SETTINGS_SECURITY_UUID_RE.test(exceptSessionId.trim()) ? exceptSessionId.trim().toLowerCase() : undefined;
    const requestId = randomUUID();
    try {
      const res = await this.assertDb().transaction(async (manager) => {
        const result = await this.sessionWriteRepository.revokeOtherSessions(manager, validLibraryId, validExcept, verifiedActor.actorRole);
        if (result.revokedCount > 0) {
          await this.recordMutation(manager, {
            libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_SECURITY_EVENTS.OTHER_SESSIONS_REVOKED,
            operation: 'OTHER_SESSIONS_REVOKED', resourceType: 'USER_SESSION', resourceId: validLibraryId, aggregateId: validLibraryId, requestId,
            reason: `Revoked ${result.revokedCount} active session(s)`,
            payload: { libraryId: validLibraryId, revokedCount: result.revokedCount, actorId: verifiedActor.actorId, requestId },
          });
        }
        return result;
      });
      if (res.sessions?.length) await this.sessionWriteRepository.invalidateSessionsCache?.(res.sessions);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.SESSIONS_REVOKED, { revokedCount: res.revokedCount }, requestId);
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists failed login attempts scoped to tenant library. */
  async listFailedLogins(libraryId?: string, query?: AdminSettingsSecurityListQueryDto): Promise<ApiSuccess<AdminSettingsSecurityFailedLoginDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    try {
      const { items, total } = await this.sessionReadRepository.listFailedLogins(this.assertDb().manager, validLibraryId, limit, offset);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.FAILED_LOGINS_LISTED, items, randomUUID(), buildPaginationMeta(total, page, limit));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists tenant staff accounts with lock status. */
  async listManagedUsers(libraryId?: string, query?: AdminSettingsSecurityListQueryDto): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    try {
      const { items, total } = await this.sessionReadRepository.listManagedUsers(this.assertDb().manager, validLibraryId, limit, offset);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.USERS_LISTED, items, randomUUID(), buildPaginationMeta(total, page, limit));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Locks or unlocks a tenant user account atomically with self-lockout guard, audit log, and outbox event. */
  async updateUserStatus(libraryId: string | undefined, targetUserId: string, actor: AdminSettingsSecurityActor | undefined, rawInput: unknown): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validUserId = this.assertUuid(targetUserId, 'userId');
    const dto = this.validateDto(AdminSettingsSecurityUpdateUserStatusDto, rawInput, 'Invalid account status payload');
    if (dto.status === 'LOCKED' && verifiedActor.actorId === validUserId) {
      throw new AdminSettingsSecurityValidationException('You cannot lock your own active admin account', { userId: ['Self-lockout is prohibited'] });
    }
    const requestId = randomUUID();
    try {
      const updated = await this.assertDb().transaction(async (manager) => {
        const res = await this.writeRepository.updateUserLockStatus(manager, { libraryId: validLibraryId, targetUserId: validUserId, status: dto.status, reason: dto.reason }, verifiedActor.actorRole);
        if (!res) throw new AdminSettingsSecurityNotFoundException('User account not found in this tenant');
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_SECURITY_EVENTS.USER_STATUS_UPDATED,
          operation: dto.status === 'LOCKED' ? 'ACCOUNT_LOCKED' : 'ACCOUNT_UNLOCKED', resourceType: 'USER_ACCOUNT',
          resourceId: validUserId, aggregateId: validUserId, requestId, reason: res.lockReason, newValue: { status: res.status },
          payload: { libraryId: validLibraryId, targetUserId: validUserId, status: res.status, actorId: verifiedActor.actorId, requestId },
        });
        return res;
      });
      await this.writeRepository.invalidateUserCache?.(validUserId);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.USER_STATUS_UPDATED, updated, requestId);
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists immutable security audit events for the tenant library. */
  async listEvents(libraryId?: string, query?: AdminSettingsSecurityEventsQueryDto): Promise<ApiSuccess<AdminSettingsSecurityEventDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    try {
      const { items, total } = await this.readRepository.listSecurityEvents(this.assertDb().manager, validLibraryId, query?.category, limit, offset);
      return this.ok(ADMIN_SETTINGS_SECURITY_MESSAGES.EVENTS_LISTED, items, randomUUID(), buildPaginationMeta(total, page, limit));
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
