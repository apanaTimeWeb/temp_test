// RESPONSIBILITY: Service orchestrating manager new member admission and options lookup inside a DB transaction.
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController -> ManagerMembersNewAdmissionService -> DataSource | ManagerMembersNewAdmissionRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerNewAdmissionDatabaseUnavailableException,
  ManagerNewAdmissionTransactionFailedException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { ManagerMembersNewAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type {
  CreateManagerNewAdmissionDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-new-admission.service implementation.
 */
@Injectable()
export class ManagerMembersNewAdmissionService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersNewAdmissionRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerNewAdmissionValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerNewAdmissionDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getOptions(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getAdmissionOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.NEW_ADMISSION_OPTIONS_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerNewAdmissionTransactionFailedException();
    }
  }

  async validateCoupon(
    libraryId: string | undefined,
    query: ManagerNewAdmissionValidateCouponQueryDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionCouponValidationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (query.branchId) this.assertUuid(query.branchId, 'branchId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.validateCoupon(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.NEW_ADMISSION_COUPON_VALID',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerNewAdmissionTransactionFailedException();
    }
  }

  async admitMember(
    libraryId: string | undefined,
    dto: CreateManagerNewAdmissionDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.admitMember(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.MEMBER_ADMITTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerNewAdmissionTransactionFailedException();
    }
  }

  async getBranchContext(
    libraryId?: string,
  ): Promise<ApiSuccess<{ branchId: string | null; branchName: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getBranchContext(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'MANAGER.NEW_ADMISSION_BRANCH_CONTEXT',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerNewAdmissionTransactionFailedException();
    }
  }
}
