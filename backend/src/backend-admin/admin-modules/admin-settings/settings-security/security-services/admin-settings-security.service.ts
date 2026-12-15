// RESPONSIBILITY: Service orchestrating admin security policy & fraud alert queries/updates.
// FLOW: AdminSettingsSecurityCommandController | AdminSettingsSecurityQueryController -> AdminSettingsSecurityService -> DataSource | AdminSettingsSecurityReadRepository | AdminSettingsSecurityWriteRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminSettingsSecurityEventsQueryDto,
  AdminSettingsSecurityListQueryDto,
  AdminSettingsSecurityPolicyUpsertDto,
  AdminSettingsSecurityUpdateUserStatusDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import {
  AdminSettingsSecurityDatabaseUnavailableException,
  AdminSettingsSecurityNotFoundException,
  AdminSettingsSecurityTransactionFailedException,
  AdminSettingsSecurityValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
  AdminSettingsSecuritySessionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-settings-security.service implementation.
 */
@Injectable()
export class AdminSettingsSecurityService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsSecurityReadRepository,
    private readonly writeRepository: AdminSettingsSecurityWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSettingsSecurityValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSettingsSecurityDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes getPolicy operation.
   * @returns Promise resolving to the operation result.
   */
  async getPolicy(libraryId?: string): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const existing = await this.readRepository.findPolicyByLibraryId(ds.manager, validLibraryId);
      const data: AdminSettingsSecurityPolicyDomain = existing ?? {
        id: validLibraryId,
        libraryId: validLibraryId,
        mfaRequired: false,
        sessionTimeoutMinutes: 60,
        maxFailedAttempts: 5,
        ipAllowlist: [],
        updatedAt: new Date().toISOString(),
      };
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_POLICY_RETRIEVED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async upsertPolicy(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = actorId?.trim() && UUID_RE.test(actorId.trim()) ? actorId.trim().toLowerCase() : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsSecurityValidationException('Invalid security policy payload');
    }

    const dto = plainToInstance(AdminSettingsSecurityPolicyUpsertDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsSecurityValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const current = await this.readRepository.findPolicyByLibraryId(manager, validLibraryId);
        const saved = await this.writeRepository.upsertPolicy(manager, {
          libraryId: validLibraryId,
          mfaRequired: dto.mfaRequired ?? dto.twoFactorRequired ?? current?.mfaRequired ?? false,
          sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? current?.sessionTimeoutMinutes ?? 60,
          maxFailedAttempts: dto.maxFailedAttempts ?? current?.maxFailedAttempts ?? 5,
          ipAllowlist: Array.from(new Set((dto.ipAllowlist ?? current?.ipAllowlist ?? []).map((ip) => ip.trim()).filter(Boolean))),
          ...(validActorId ? { actorId: validActorId } : {}),
        });
        return {
          success: true,
          message: 'ADMIN.SETTINGS_SECURITY_POLICY_UPDATED',
          data: saved,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async listFraudAlerts(
    libraryId?: string,
    branchId?: string,
    query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityFraudAlertDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.resolvePage(query);

    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listFraudAlerts(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_FRAUD_ALERTS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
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

  async listSessions(
    libraryId?: string,
    currentSessionId?: string,
    query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecuritySessionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listActiveSessions(ds.manager, validLibraryId, currentSessionId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_SESSIONS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async revokeSession(libraryId: string | undefined, sessionId: string, actorId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSessionId = this.assertUuid(sessionId, 'sessionId');
    const validActorId = actorId?.trim() && UUID_RE.test(actorId.trim()) ? actorId.trim().toLowerCase() : undefined;
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const revoked = await this.writeRepository.revokeSession(manager, validLibraryId, validSessionId, validActorId);
        if (!revoked) {
          throw new AdminSettingsSecurityNotFoundException('Active session not found');
        }
        return {
          success: true,
          message: 'ADMIN.SETTINGS_SECURITY_SESSION_REVOKED',
          data: revoked,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async revokeOtherSessions(libraryId: string | undefined, exceptSessionId?: string, actorId?: string): Promise<ApiSuccess<{ revokedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validExcept = exceptSessionId?.trim() && UUID_RE.test(exceptSessionId.trim()) ? exceptSessionId.trim().toLowerCase() : undefined;
    const validActorId = actorId?.trim() && UUID_RE.test(actorId.trim()) ? actorId.trim().toLowerCase() : undefined;
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const result = await this.writeRepository.revokeOtherSessions(manager, validLibraryId, validExcept, validActorId);
        return {
          success: true,
          message: 'ADMIN.SETTINGS_SECURITY_SESSIONS_REVOKED',
          data: result,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async listFailedLogins(
    libraryId?: string,
    query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityFailedLoginDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listFailedLogins(ds.manager, validLibraryId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_FAILED_LOGINS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async listManagedUsers(
    libraryId?: string,
    query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listManagedUsers(ds.manager, validLibraryId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_USERS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async updateUserStatus(
    libraryId: string | undefined,
    targetUserId: string,
    actorId: string | undefined,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validUserId = this.assertUuid(targetUserId, 'userId');
    const validActorId = actorId?.trim() && UUID_RE.test(actorId.trim()) ? actorId.trim().toLowerCase() : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsSecurityValidationException('Invalid account status payload');
    }
    const dto = plainToInstance(AdminSettingsSecurityUpdateUserStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsSecurityValidationException('Validation failed', fieldErrors);
    }

    if (dto.status === 'LOCKED' && validActorId && validActorId === validUserId) {
      throw new AdminSettingsSecurityValidationException('You cannot lock your own active admin account', {
        userId: ['Self-lockout is prohibited'],
      });
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.writeRepository.updateUserLockStatus(manager, {
          libraryId: validLibraryId,
          targetUserId: validUserId,
          status: dto.status,
          reason: dto.reason,
          actorId: validActorId,
        });
        if (!updated) {
          throw new AdminSettingsSecurityNotFoundException('User account not found in this tenant');
        }
        return {
          success: true,
          message: 'ADMIN.SETTINGS_SECURITY_USER_STATUS_UPDATED',
          data: updated,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }

  async listEvents(
    libraryId?: string,
    query?: AdminSettingsSecurityEventsQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityEventDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page, limit, offset } = this.resolvePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listSecurityEvents(ds.manager, validLibraryId, query?.category, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SECURITY_EVENTS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSecurityTransactionFailedException();
    }
  }
}
