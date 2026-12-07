// RESPONSIBILITY: Service orchestrating manager CRM enquiries and follow-ups.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerEnquiryDomain } from '../enquiries-domain/manager-members-enquiries.domain.ts';
import type {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '../enquiries-dto/manager-members-enquiries.dto.ts';
import {
  ManagerMembersEnquiriesDatabaseUnavailableException,
  ManagerMembersEnquiriesTransactionFailedException,
  ManagerMembersEnquiriesValidationException,
} from '../enquiries-exceptions/manager-members-enquiries.exceptions.ts';
import { ManagerMembersEnquiriesRepository } from '../enquiries-repositories/manager-members-enquiries.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    gymId: string | undefined,
    query: ManagerEnquiriesListQueryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listEnquiries(ds.manager, validGymId, query);
      return {
        success: true,
        message: 'MANAGER.ENQUIRIES_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersEnquiriesTransactionFailedException();
    }
  }

  async getEnquiryById(gymId: string | undefined, id: string): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getEnquiryById(ds.manager, validGymId, validId);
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
    gymId: string | undefined,
    dto: CreateManagerEnquiryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createEnquiry(em, validGymId, dto));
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
    gymId: string | undefined,
    id: string,
    dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.addFollowUp(em, validGymId, validId, dto));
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
    gymId: string | undefined,
    id: string,
    dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateStatus(em, validGymId, validId, dto));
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
}
