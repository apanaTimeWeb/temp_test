// RESPONSIBILITY: Service orchestrating admin profile settings queries and updates.
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileQueryController -> AdminSettingsProfileService -> DataSource | AdminSettingsProfileReadRepository | AdminSettingsProfileWriteRepository | AdminSettingsProfileMapper

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { z } from 'zod';

import { AdminSettingsProfileUpdateRequestDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import {
  AdminSettingsProfileDatabaseUnavailableException,
  AdminSettingsProfileNotFoundException,
  AdminSettingsProfileTransactionFailedException,
  AdminSettingsProfileValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';
import { AdminSettingsProfileMapper } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';
import { AdminSettingsProfileWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSubscriptionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AdminChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New password and confirm password do not match',
    path: ['confirmPassword'],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

function verifyScryptPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function deriveInitials(libraryName: string): string {
  return libraryName.split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2).toUpperCase() || 'LA';
}

/**
 * admin-settings-profile.service implementation.
 */
@Injectable()
export class AdminSettingsProfileService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsProfileReadRepository,
    private readonly writeRepository: AdminSettingsProfileWriteRepository,
    private readonly mapper: AdminSettingsProfileMapper,
  ) {}

  private assertLibraryId(libraryId?: string): string {
    const trimmed = libraryId?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSettingsProfileValidationException('Valid x-library-id UUID header is required', {
        libraryId: ['Valid x-library-id UUID header is required'],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSettingsProfileDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes getProfile operation.
   * @returns Promise resolving to the operation result.
   */
  async getProfile(libraryId?: string): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    const validLibraryId = this.assertLibraryId(libraryId);
    const ds = this.assertDb();

    try {
      const domain = await this.readRepository.findByLibraryId(ds.manager, validLibraryId);
      if (!domain) {
        const lib = await this.readRepository.findLibraryFallback(ds.manager, validLibraryId);
        const libraryName = (lib?.name ?? 'Library Admin').trim() || 'Library Admin';
        const initials = deriveInitials(libraryName);
        return {
          success: true,
          message: 'ADMIN.SETTINGS_PROFILE_RETRIEVED',
          data: {
            id: validLibraryId,
            libraryId: validLibraryId,
            libraryName,
            initials,
            contactEmail: lib?.contact_email ?? '—',
            contactPhone: lib?.contact_phone ?? '—',
            businessTimezone: 'Asia/Kolkata',
            currencyCode: 'INR',
            logoUrl: null,
            bio: null,
            licenseKey: null,
            saasSubscriptionStatus: 'ACTIVE',
            saasPlanId: null,
            saasSubscriptionId: null,
            platformConfigDefaultId: null,
            updatedAt: new Date().toISOString(),
          },
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      }
      return {
        success: true,
        message: 'ADMIN.SETTINGS_PROFILE_RETRIEVED',
        data: this.mapper.toResponseDto(domain),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }

  async updateProfile(
    libraryId: string | undefined,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    const validLibraryId = this.assertLibraryId(libraryId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsProfileValidationException('Invalid profile update payload');
    }

    const dto = plainToInstance(AdminSettingsProfileUpdateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) {
        fieldErrors[err.property] = Object.values(err.constraints ?? {});
      }
      throw new AdminSettingsProfileValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.readRepository.findByLibraryId(manager, validLibraryId);
        const libraryName = (dto.libraryName ?? existing?.libraryName ?? '').trim();
        const contactEmail = (dto.contactEmail ?? dto.email ?? existing?.contactEmail ?? '').trim().toLowerCase();
        const contactPhone = (dto.contactPhone ?? dto.phone ?? existing?.contactPhone ?? '').replace(/\s+/g, '');

        if (!libraryName || !contactEmail || !contactPhone) {
          throw new AdminSettingsProfileValidationException('libraryName, contactEmail, and contactPhone are required');
        }

        const derivedInitials = deriveInitials(libraryName);
        const initials = dto.initials !== undefined
          ? dto.initials.trim()
          : (libraryName !== existing?.libraryName ? derivedInitials : (existing?.initials ?? derivedInitials));

        const updated = await this.writeRepository.upsertProfile(manager, {
          libraryId: validLibraryId,
          libraryName,
          contactEmail,
          contactPhone,
          businessTimezone: (dto.businessTimezone ?? existing?.businessTimezone ?? 'Asia/Kolkata').trim(),
          currencyCode: dto.currencyCode ?? existing?.currencyCode ?? 'INR',
          initials,
          logoUrl: dto.logoUrl !== undefined ? dto.logoUrl.trim() : existing?.logoUrl,
          bio: dto.bio !== undefined ? dto.bio.trim() : existing?.bio,
        });

        return {
          success: true,
          message: 'ADMIN.SETTINGS_PROFILE_UPDATED',
          data: this.mapper.toResponseDto(updated),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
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

    const parsed = AdminChangePasswordSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new AdminSettingsProfileValidationException(parsed.error.issues[0]?.message ?? 'Invalid password payload');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const user = await this.readRepository.findUserForPasswordChange(manager, trimmedUserId);
        if (!user || !user.password_hash || !verifyScryptPassword(parsed.data.currentPassword, user.password_hash)) {
          throw new AdminSettingsProfileValidationException('Current password is incorrect', {
            currentPassword: ['Current password is incorrect'],
          });
        }

        const salt = randomBytes(16).toString('hex');
        const derived = scryptSync(parsed.data.newPassword, salt, 64).toString('hex');
        const newHash = `${salt}:${derived}`;

        await this.writeRepository.updateUserPassword(manager, trimmedUserId, user.email, newHash);

        return {
          success: true,
          message: 'ADMIN.PASSWORD_UPDATED',
          data: { updated: true, mustChangePassword: false },
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }

  async listSessions(
    userId?: string,
    currentSessionId?: string,
  ): Promise<ApiSuccess<AdminSettingsProfileSessionDomain[]>> {
    const trimmedUserId = userId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listUserSessions(ds.manager, trimmedUserId.toLowerCase(), currentSessionId);
      return {
        success: true,
        message: 'ADMIN.PROFILE_SESSIONS_LISTED',
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }

  async revokeSession(userId: string | undefined, sessionId: string): Promise<ApiSuccess<{ id: string }>> {
    const trimmedUserId = userId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    const trimmedSessionId = sessionId?.trim().toLowerCase();
    if (!trimmedSessionId || !UUID_RE.test(trimmedSessionId)) {
      throw new AdminSettingsProfileValidationException('Valid sessionId UUID is required');
    }
    const ds = this.assertDb();
    try {
      const revoked = await this.writeRepository.revokeUserSession(ds.manager, trimmedUserId.toLowerCase(), trimmedSessionId);
      if (!revoked) {
        throw new AdminSettingsProfileNotFoundException();
      }
      return {
        success: true,
        message: 'ADMIN.PROFILE_SESSION_REVOKED',
        data: revoked,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }

  async listLoginHistory(userId?: string): Promise<ApiSuccess<AdminSettingsProfileLoginHistoryDomain[]>> {
    const trimmedUserId = userId?.trim();
    if (!trimmedUserId || !UUID_RE.test(trimmedUserId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listUserLoginHistory(ds.manager, trimmedUserId.toLowerCase());
      return {
        success: true,
        message: 'ADMIN.PROFILE_HISTORY_LISTED',
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }

  async getSubscription(libraryId?: string): Promise<ApiSuccess<AdminSettingsProfileSubscriptionDomain>> {
    const validLibraryId = this.assertLibraryId(libraryId);
    const ds = this.assertDb();
    try {
      const summary = await this.readRepository.findSubscriptionSummary(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'ADMIN.PROFILE_SUBSCRIPTION_RETRIEVED',
        data: summary,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsProfileTransactionFailedException();
    }
  }
}
