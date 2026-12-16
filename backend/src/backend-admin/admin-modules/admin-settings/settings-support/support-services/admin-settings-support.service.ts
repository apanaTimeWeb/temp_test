// RESPONSIBILITY: Service orchestrating admin support ticket listing, detail & creation.
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportQueryController -> AdminSettingsSupportService -> DataSource | AdminSettingsSupportReadRepository | AdminSettingsSupportWriteRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminSettingsSupportCreateTicketDto,
  AdminSettingsSupportListQueryDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-dto/admin-settings-support.dto.js';
import {
  AdminSettingsSupportDatabaseUnavailableException,
  AdminSettingsSupportNotFoundException,
  AdminSettingsSupportTransactionFailedException,
  AdminSettingsSupportValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';
import { AdminSettingsSupportReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.js';
import { AdminSettingsSupportWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSupportAnnouncementDomain,
  AdminSettingsSupportTicketDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-settings-support.service implementation.
 */
@Injectable()
export class AdminSettingsSupportService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsSupportReadRepository,
    private readonly writeRepository: AdminSettingsSupportWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSettingsSupportValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSettingsSupportDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listTickets operation with bounded pagination.
   * @returns Promise resolving to the paginated support tickets.
   */
  async listTickets(
    libraryId?: string,
    branchId?: string,
    query?: AdminSettingsSupportListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain[]>> {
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
      throw new AdminSettingsSupportValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SUPPORT_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSupportTransactionFailedException();
    }
  }

  /**
   * @description Executes getTicket operation.
   * @returns Promise resolving to the operation result.
   */
  async getTicket(libraryId: string | undefined, ticketId: string, branchId?: string): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.readRepository.findById(ds.manager, validLibraryId, validTicketId, validBranchId);
      if (!item) throw new AdminSettingsSupportNotFoundException();
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SUPPORT_RETRIEVED',
        data: item,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSupportTransactionFailedException();
    }
  }

  async createTicket(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trimmedActorId = actorId?.trim();
    const validActorId = trimmedActorId && UUID_RE.test(trimmedActorId) ? trimmedActorId.toLowerCase() : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsSupportValidationException('Invalid support ticket payload');
    }

    const dto = plainToInstance(AdminSettingsSupportCreateTicketDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsSupportValidationException('Validation failed', fieldErrors);
    }

    if (dto.subject.trim().length === 0 || dto.description.trim().length === 0) {
      throw new AdminSettingsSupportValidationException('Subject and description must not be blank');
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.readRepository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminSettingsSupportNotFoundException();

        const created = await this.writeRepository.createTicket(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          category: dto.category,
          subject: dto.subject.trim(),
          description: dto.description.trim(),
          priority: dto.priority ?? 'MEDIUM',
          ...(validActorId ? { actorId: validActorId } : {}),
        });

        return {
          success: true,
          message: 'ADMIN.SETTINGS_SUPPORT_CREATED',
          data: created,
          requestId: randomUUID(),
          statusCode: HttpStatus.CREATED,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSupportTransactionFailedException();
    }
  }

  async listAnnouncements(libraryId?: string): Promise<ApiSuccess<AdminSettingsSupportAnnouncementDomain[]>> {
    this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listAnnouncements(ds.manager, 25);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_SUPPORT_ANNOUNCEMENTS_LISTED',
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsSupportTransactionFailedException();
    }
  }
}
