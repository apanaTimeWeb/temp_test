// RESPONSIBILITY: Service orchestrating manager CRM enquiries and follow-ups.
// FLOW: ManagerMembersEnquiriesCommandController | ManagerMembersEnquiriesQueryController -> ManagerMembersEnquiriesService -> DataSource | ManagerMembersEnquiriesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerMembersEnquiriesDatabaseUnavailableException,
  ManagerMembersEnquiriesTransactionFailedException,
  ManagerMembersEnquiriesValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { ManagerMembersEnquiriesRepository } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-enquiries.service implementation.
 */
@Injectable()
export class ManagerMembersEnquiriesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersEnquiriesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersEnquiriesValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersEnquiriesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listEnquiries(
    libraryId: string | undefined,
    query: ManagerEnquiriesListQueryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listEnquiries(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.ENQUIRIES_LISTED',
        data: items,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Executes getEnquiryById operation.
   * @returns Promise resolving to the operation result.
   */
  async getEnquiryById(libraryId: string | undefined, id: string): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getEnquiryById(ds.manager, validLibraryId, validId);
      return {
        success: true,
        message: 'MANAGER.ENQUIRY_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async createEnquiry(
    libraryId: string | undefined,
    dto: CreateManagerEnquiryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createEnquiry(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.ENQUIRY_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async addFollowUp(
    libraryId: string | undefined,
    id: string,
    dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.addFollowUp(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.ENQUIRY_FOLLOW_UP_ADDED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateStatus(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.ENQUIRY_STATUS_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async bulkDeleteEnquiries(
    libraryId: string | undefined,
    ids: string[],
  ): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validIds = ids.map((id) => this.assertUuid(id, 'id'));
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.softDeleteEnquiries(em, validLibraryId, validIds));
      return {
        success: true,
        message: 'MANAGER.ENQUIRIES_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async getBranchContext(
    libraryId: string | undefined,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getBranchContext(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'MANAGER.ENQUIRIES_BRANCH_CONTEXT',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }
}
