// RESPONSIBILITY: Service orchestrating manager security overview and policy updates.
// FLOW: ManagerSettingsSecurityCommandController | ManagerSettingsSecurityQueryController -> ManagerSettingsSecurityService -> DataSource | ManagerSettingsSecurityRepository

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, NotFoundException, Optional, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { z } from 'zod';

import {
  ManagerSettingsSecurityDatabaseUnavailableException,
  ManagerSettingsSecurityTransactionFailedException,
  ManagerSettingsSecurityValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';
import { ManagerSettingsSecurityRepository } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ManagerChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'New password must include an uppercase letter')
      .regex(/[0-9]/, 'New password must include a number'),
    confirmPassword: z.string().min(1, 'Confirm password is required').max(128),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

function verifyScryptPassword(raw: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = scryptSync(raw, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

/**
 * manager-settings-security.service implementation.
 */
@Injectable()
export class ManagerSettingsSecurityService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsSecurityRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerSettingsSecurityValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerSettingsSecurityDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getSecurityOverview(
    libraryId?: string,
    branchId?: string,
    actorUserId?: string,
    currentSessionId?: string,
    limit?: number,
    offset?: number,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = actorUserId?.trim() ? this.assertUuid(actorUserId, 'userId') : undefined;
    const validSessionId =
      currentSessionId?.trim() && UUID_RE.test(currentSessionId.trim()) ? currentSessionId.trim().toLowerCase() : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.getSecurityOverview(
        ds.manager,
        validLibraryId,
        validBranchId,
        validActorId,
        validSessionId,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'MANAGER.SECURITY_OVERVIEW_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsSecurityTransactionFailedException();
    }
  }

  async updateSecurityPolicy(
    libraryId: string | undefined,
    dto: UpdateManagerSecurityPolicyDto,
    actorUserId?: string,
    currentSessionId?: string,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = actorUserId?.trim() ? this.assertUuid(actorUserId, 'userId') : undefined;
    const validSessionId =
      currentSessionId?.trim() && UUID_RE.test(currentSessionId.trim()) ? currentSessionId.trim().toLowerCase() : undefined;
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) =>
        this.repository.updateSecurityPolicy(em, validLibraryId, dto, validActorId, validSessionId),
      );
      return {
        success: true,
        message: 'MANAGER.SECURITY_POLICY_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsSecurityTransactionFailedException();
    }
  }

  async revokeSession(
    libraryId: string | undefined,
    actorUserId: string | undefined,
    sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    this.assertUuid(libraryId, 'libraryId');
    const trimmedUserId = actorUserId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    const validSessionId = this.assertUuid(sessionId, 'sessionId');
    const ds = this.assertDb();

    try {
      const result = await ds.transaction((em) =>
        this.repository.revokeSession(em, trimmedUserId, validSessionId),
      );
      if (!result) {
        throw new NotFoundException('Active session not found or already revoked');
      }
      return {
        success: true,
        message: 'MANAGER.SESSION_REVOKED',
        data: result,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsSecurityTransactionFailedException();
    }
  }

  async revokeOtherSessions(
    libraryId: string | undefined,
    actorUserId: string | undefined,
    currentSessionId?: string,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    this.assertUuid(libraryId, 'libraryId');
    const trimmedUserId = actorUserId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    const validCurrentId =
      currentSessionId?.trim() && UUID_RE.test(currentSessionId.trim()) ? currentSessionId.trim().toLowerCase() : undefined;
    const ds = this.assertDb();

    try {
      const result = await ds.transaction((em) =>
        this.repository.revokeOtherSessions(em, trimmedUserId, validCurrentId),
      );
      return {
        success: true,
        message: 'MANAGER.OTHER_SESSIONS_REVOKED',
        data: result,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsSecurityTransactionFailedException();
    }
  }

  async changePassword(
    userId: string | undefined,
    rawInput: unknown,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const trimmedUserId = userId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }

    const parsed = ManagerChangePasswordSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ManagerSettingsSecurityValidationException(parsed.error.issues[0]?.message ?? 'Invalid password payload');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const user = await this.repository.lockUserForPasswordUpdate(manager, trimmedUserId);
        if (!user || !user.password_hash || !verifyScryptPassword(parsed.data.currentPassword, user.password_hash)) {
          throw new ManagerSettingsSecurityValidationException('Current password is incorrect');
        }

        const salt = randomBytes(16).toString('hex');
        const derived = scryptSync(parsed.data.newPassword, salt, 64).toString('hex');
        const newHash = `${salt}:${derived}`;

        await this.repository.updateUserPassword(manager, trimmedUserId, newHash);

        return {
          success: true,
          message: 'MANAGER.PASSWORD_UPDATED',
          data: { updated: true, mustChangePassword: false },
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsSecurityTransactionFailedException();
    }
  }
}
