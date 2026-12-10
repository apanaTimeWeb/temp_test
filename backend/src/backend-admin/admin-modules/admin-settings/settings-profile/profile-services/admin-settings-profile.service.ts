// RESPONSIBILITY: Service orchestrating admin profile settings queries and updates.
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileQueryController -> AdminSettingsProfileService -> DataSource | AdminSettingsProfileReadRepository | AdminSettingsProfileWriteRepository | AdminSettingsProfileMapper

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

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
import type { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
        throw new AdminSettingsProfileNotFoundException();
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

        const updated = await this.writeRepository.upsertProfile(manager, {
          libraryId: validLibraryId,
          libraryName,
          contactEmail,
          contactPhone,
          businessTimezone: (dto.businessTimezone ?? existing?.businessTimezone ?? 'Asia/Kolkata').trim(),
          currencyCode: dto.currencyCode ?? existing?.currencyCode ?? 'INR',
          initials: dto.initials !== undefined ? dto.initials.trim() : existing?.initials,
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
}
