// RESPONSIBILITY: Service orchestrating branch notice listing, creation & deletion.
// FLOW: AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController -> AdminCommunicationNoticesService -> DataSource | AdminCommunicationNoticesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  AdminCommunicationNoticeCreateDto,
  AdminCommunicationNoticeUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import {
  AdminCommunicationNoticesDatabaseUnavailableException,
  AdminCommunicationNoticesTransactionFailedException,
  AdminCommunicationNoticesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationNoticeBroadcastDomain,
  AdminCommunicationNoticeDomain,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-communication-notices.service implementation.
 */
@Injectable()
export class AdminCommunicationNoticesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationNoticesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminCommunicationNoticesValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminCommunicationNoticesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listNotices(
    libraryId?: string,
    branchId?: string,
    priority?: string,
    activeOnly?: string,
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safePage = Number.isSafeInteger(Number(page)) && Number(page) >= 1 ? Number(page) : 1;
    const safeLimit = Number.isSafeInteger(Number(limit)) ? Math.min(100, Math.max(1, Number(limit))) : 20;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listNotices(
        ds.manager,
        validLibraryId,
        validBranchId,
        priority?.trim() || undefined,
        activeOnly === 'true',
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.NOTICES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationNoticesTransactionFailedException();
    }
  }

  /**
   * @description Executes createNotice operation.
   * @returns Promise resolving to the operation result.
   */
  async createNotice(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminCommunicationNoticesValidationException('Invalid notice payload');
    }
    const dto = plainToInstance(AdminCommunicationNoticeCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationNoticesValidationException('Validation failed');

    const title = dto.title.trim();
    const message = dto.message.trim();
    if (!title || !message) {
      throw new AdminCommunicationNoticesValidationException('title and message cannot be blank');
    }

    const normalizedChannels = (dto.channels ?? ['WHATSAPP']).map((c) => c.trim().toUpperCase()).filter(Boolean);
    const ds = this.assertDb();
    try {
      const created = await ds.transaction(async (manager) =>
        this.repository.createNotice(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          superadminNoticeId: dto.superadminNoticeId?.toLowerCase() ?? null,
          title,
          message,
          validTill: dto.validTill.slice(0, 10),
          priority: dto.priority ?? 'STANDARD',
          channels: normalizedChannels.length > 0 ? normalizedChannels : ['WHATSAPP'],
        }),
      );
      return { success: true, message: 'ADMIN.NOTICE_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationNoticesTransactionFailedException();
    }
  }

  async deleteNotice(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteNotice(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.NOTICE_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationNoticesTransactionFailedException();
    }
  }

  async updateNotice(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    scopedBranchId?: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validScopedBranch = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminCommunicationNoticesValidationException('Invalid notice update payload');
    }
    const dto = plainToInstance(AdminCommunicationNoticeUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationNoticesValidationException('Validation failed');

    const title = dto.title !== undefined ? dto.title.trim() : undefined;
    const message = dto.message !== undefined ? dto.message.trim() : undefined;
    if (title !== undefined && !title) throw new AdminCommunicationNoticesValidationException('title cannot be blank');
    if (message !== undefined && !message) throw new AdminCommunicationNoticesValidationException('message cannot be blank');

    const normalizedChannels =
      dto.channels !== undefined
        ? (() => {
            const cleaned = dto.channels.map((c) => c.trim().toUpperCase()).filter(Boolean);
            return cleaned.length > 0 ? cleaned : ['WHATSAPP'];
          })()
        : undefined;

    const ds = this.assertDb();
    try {
      const updated = await ds.transaction(async (manager) =>
        this.repository.updateNotice(manager, {
          libraryId: validLibraryId,
          id: validId,
          branchId: dto.branchId?.toLowerCase(),
          title,
          message,
          validTill: dto.validTill?.slice(0, 10),
          priority: dto.priority,
          channels: normalizedChannels,
          scopedBranchId: validScopedBranch,
        }),
      );
      return { success: true, message: 'ADMIN.NOTICE_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationNoticesTransactionFailedException();
    }
  }

  async broadcastNotice(
    libraryId: string | undefined,
    id: string,
    scopedBranchId?: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeBroadcastDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validScopedBranch = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const result = await ds.transaction(async (manager) =>
        this.repository.broadcastNotice(manager, validLibraryId, validId, validScopedBranch),
      );
      return { success: true, message: 'ADMIN.NOTICE_BROADCASTED', data: result, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationNoticesTransactionFailedException();
    }
  }
}
