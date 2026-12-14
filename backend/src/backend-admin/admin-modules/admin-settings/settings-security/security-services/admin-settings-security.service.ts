// RESPONSIBILITY: Service orchestrating admin security policy & fraud alert queries/updates.
// FLOW: AdminSettingsSecurityCommandController | AdminSettingsSecurityQueryController -> AdminSettingsSecurityService -> DataSource | AdminSettingsSecurityReadRepository | AdminSettingsSecurityWriteRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminSettingsSecurityListQueryDto,
  AdminSettingsSecurityPolicyUpsertDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import {
  AdminSettingsSecurityDatabaseUnavailableException,
  AdminSettingsSecurityTransactionFailedException,
  AdminSettingsSecurityValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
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
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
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
          ipAllowlist: (dto.ipAllowlist ?? current?.ipAllowlist ?? []).map((ip) => ip.trim()).filter(Boolean),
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

    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminSettingsSecurityValidationException('Invalid pagination parameters');
    }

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
}
