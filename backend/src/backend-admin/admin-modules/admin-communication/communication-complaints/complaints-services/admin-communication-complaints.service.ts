// RESPONSIBILITY: Service orchestrating member complaint listing, submission & resolution.
// FLOW: AdminCommunicationComplaintsCommandController | AdminCommunicationComplaintsQueryController -> AdminCommunicationComplaintsService -> DataSource | AdminCommunicationComplaintsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminCommunicationComplaintCreateDto,
  AdminCommunicationComplaintUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import {
  AdminCommunicationComplaintsDatabaseUnavailableException,
  AdminCommunicationComplaintsTransactionFailedException,
  AdminCommunicationComplaintsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-exceptions/admin-communication-complaints.exceptions.js';
import { AdminCommunicationComplaintsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-communication-complaints.service implementation.
 */
@Injectable()
export class AdminCommunicationComplaintsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationComplaintsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminCommunicationComplaintsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminCommunicationComplaintsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listComplaints(
    libraryId?: string,
    branchId?: string,
    status?: string,
    priority?: string,
    escalated?: string,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const escalatedFlag = escalated === 'true' ? true : escalated === 'false' ? false : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listComplaints(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        priority?.trim() || undefined,
        escalatedFlag,
      );
      return { success: true, message: 'ADMIN.COMPLAINTS_LISTED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationComplaintsTransactionFailedException();
    }
  }

  /**
   * @description Executes createComplaint operation.
   * @returns Promise resolving to the operation result.
   */
  async createComplaint(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminCommunicationComplaintsValidationException('Invalid complaint payload');
    }
    const dto = plainToInstance(AdminCommunicationComplaintCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationComplaintsValidationException('Validation failed');

    const subject = dto.subject.trim();
    const description = dto.description.trim();
    if (!subject || !description) {
      throw new AdminCommunicationComplaintsValidationException('subject and description cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const created = await this.repository.createComplaint(ds.manager, {
        libraryId: validLibraryId,
        branchId: dto.branchId.toLowerCase(),
        memberId: dto.memberId?.toLowerCase() ?? null,
        anonymous: Boolean(dto.anonymous),
        subject,
        description,
        priority: dto.priority ?? 'MEDIUM',
        category: dto.category?.trim() ?? null,
        seatNumber: dto.seatNumber?.trim() ?? null,
        studentPhone: dto.studentPhone?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.COMPLAINT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationComplaintsTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminCommunicationComplaintsValidationException('Invalid status payload');
    }
    const dto = plainToInstance(AdminCommunicationComplaintUpdateStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationComplaintsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateStatus(
        ds.manager,
        validLibraryId,
        validId,
        {
          status: dto.status,
          isEscalatedToHq: dto.isEscalatedToHq,
          resolvedBy: dto.resolvedBy?.trim(),
          resolvedNote: dto.resolvedNote?.trim(),
        },
        validBranchId,
      );
      return { success: true, message: 'ADMIN.COMPLAINT_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminCommunicationComplaintsTransactionFailedException();
    }
  }
}
