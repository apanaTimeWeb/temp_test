// RESPONSIBILITY: Service orchestrating CRM enquiries & follow-ups.
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesQueryController -> AdminMembersEnquiriesService -> DataSource | AdminMembersEnquiriesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminMembersEnquiryCreateDto,
  AdminMembersEnquiryFollowUpDto,
  AdminMembersEnquiryStatusUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import {
  AdminMembersEnquiriesDatabaseUnavailableException,
  AdminMembersEnquiriesNotFoundException,
  AdminMembersEnquiriesTransactionFailedException,
  AdminMembersEnquiriesValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-members-enquiries.service implementation.
 */
@Injectable()
export class AdminMembersEnquiriesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersEnquiriesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminMembersEnquiriesValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersEnquiriesDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listEnquiries operation.
   * @returns Promise resolving to the operation result.
   */
  async listEnquiries(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.ENQUIRIES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Executes getEnquiry operation.
   * @returns Promise resolving to the operation result.
   */
  async getEnquiry(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.findById(ds.manager, validLibraryId, validId, validBranchId);
      if (!item) throw new AdminMembersEnquiriesNotFoundException();
      return { success: true, message: 'ADMIN.ENQUIRY_RETRIEVED', data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Executes createEnquiry operation.
   * @returns Promise resolving to the operation result.
   */
  async createEnquiry(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersEnquiriesValidationException('Invalid enquiry payload');
    const dto = plainToInstance(AdminMembersEnquiryCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersEnquiriesValidationException('Validation failed', fieldErrors);
    }
    if (dto.name.trim().length === 0) throw new AdminMembersEnquiriesValidationException('Name must not be blank');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.repository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminMembersEnquiriesNotFoundException();
        const created = await this.repository.createEnquiry(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          name: dto.name.trim(),
          phone: dto.phone.replace(/\s+/g, ''),
          preferredShift: dto.preferredShift?.trim() ?? null,
          source: dto.source?.trim() ?? null,
          handledBy: dto.handledBy?.trim() ?? null,
          notes: dto.notes?.trim() ?? null,
          enquiryDate: dto.enquiryDate ? dto.enquiryDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
        });
        return { success: true, message: 'ADMIN.ENQUIRY_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Executes updateStatus operation.
   * @returns Promise resolving to the operation result.
   */
  async updateStatus(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersEnquiriesValidationException('Invalid status payload');
    const dto = plainToInstance(AdminMembersEnquiryStatusUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersEnquiriesValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateStatus(
        ds.manager,
        validLibraryId,
        validId,
        dto.status,
        dto.lostReason?.trim() ?? null,
        dto.convertedMemberId?.toLowerCase() ?? null,
        validBranchId,
      );
      if (!updated) throw new AdminMembersEnquiriesNotFoundException();
      return { success: true, message: 'ADMIN.ENQUIRY_STATUS_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  async addFollowUp(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryFollowUpDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersEnquiriesValidationException('Invalid follow-up payload');
    const dto = plainToInstance(AdminMembersEnquiryFollowUpDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersEnquiriesValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findById(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersEnquiriesNotFoundException();
        const followUp = await this.repository.addFollowUp(
          manager,
          validLibraryId,
          validId,
          {
            followUpDate: dto.followUpDate.slice(0, 10),
            remark: dto.remark.trim(),
            byStaff: dto.byStaff.trim(),
          },
          validBranchId,
        );
        return { success: true, message: 'ADMIN.ENQUIRY_FOLLOWUP_ADDED', data: followUp, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Lists active staff counselors owned by CRM enquiries workflow.
   */
  async listStaffOptions(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; roleLabel: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listStaffOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'ADMIN.ENQUIRY_STAFF_LISTED',
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }

  /**
   * @description Lists active shift options owned by CRM enquiries workflow.
   */
  async listShiftOptions(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listShiftOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'ADMIN.ENQUIRY_SHIFTS_LISTED',
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersEnquiriesTransactionFailedException();
    }
  }
}
