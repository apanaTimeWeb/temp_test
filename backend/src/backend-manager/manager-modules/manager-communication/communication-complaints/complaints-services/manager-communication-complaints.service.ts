// RESPONSIBILITY: Service orchestrating manager member complaints listing, logging, and resolution.
// FLOW: ManagerCommunicationComplaintsCommandController | ManagerCommunicationComplaintsQueryController -> ManagerCommunicationComplaintsService -> DataSource | ManagerCommunicationComplaintsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerCommunicationComplaintsDatabaseUnavailableException,
  ManagerCommunicationComplaintsTransactionFailedException,
  ManagerCommunicationComplaintsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';
import { ManagerCommunicationComplaintsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  CreateManagerComplaintDto,
  ManagerComplaintsQueryDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-communication-complaints.service implementation.
 */
@Injectable()
export class ManagerCommunicationComplaintsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationComplaintsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerCommunicationComplaintsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerCommunicationComplaintsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listComplaints(
    libraryId: string | undefined,
    query: ManagerComplaintsQueryDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listComplaints(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.COMPLAINTS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationComplaintsTransactionFailedException();
    }
  }

  async createComplaint(
    libraryId: string | undefined,
    dto: CreateManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createComplaint(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.COMPLAINT_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationComplaintsTransactionFailedException();
    }
  }

  async resolveComplaint(
    libraryId: string | undefined,
    id: string,
    dto: ResolveManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.resolveComplaint(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.COMPLAINT_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationComplaintsTransactionFailedException();
    }
  }

  async listMemberOptions(
    libraryId: string | undefined,
    branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; shiftName: string | null; status: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listMemberOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.COMPLAINTS_MEMBER_OPTIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationComplaintsTransactionFailedException();
    }
  }
}
