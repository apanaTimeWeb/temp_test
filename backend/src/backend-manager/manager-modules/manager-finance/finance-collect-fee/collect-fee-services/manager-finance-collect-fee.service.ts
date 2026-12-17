// RESPONSIBILITY: Service orchestrating manager fee collection, student lookup, and payment modes.
// FLOW: ManagerFinanceCollectFeeCommandController | ManagerFinanceCollectFeeQueryController -> ManagerFinanceCollectFeeService -> DataSource | ManagerFinanceCollectFeeRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { MANAGER_COLLECT_FEE_PAYMENT_MODES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerFinanceCollectFeeDatabaseUnavailableException,
  ManagerFinanceCollectFeeTransactionFailedException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
  ManagerCollectFeeValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-collect-fee.service implementation.
 */
@Injectable()
export class ManagerFinanceCollectFeeService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceCollectFeeRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceCollectFeeValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceCollectFeeDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async lookupStudents(
    libraryId: string | undefined,
    query: ManagerCollectFeeLookupQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.lookupStudents(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.COLLECT_FEE_STUDENTS_FOUND',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceCollectFeeTransactionFailedException();
    }
  }

  async getStudentPlan(
    libraryId: string | undefined,
    studentId: string,
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validStudentId = this.assertUuid(studentId, 'studentId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getStudentPlan(ds.manager, validLibraryId, validStudentId);
      return {
        success: true,
        message: 'MANAGER.COLLECT_FEE_STUDENT_PLAN_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceCollectFeeTransactionFailedException();
    }
  }

  /**
   * @description Executes getPaymentModes operation.
   * @returns Operation result.
   */
  getPaymentModes(libraryId: string | undefined): ApiSuccess<readonly string[]> {
    this.assertUuid(libraryId, 'libraryId');
    return {
      success: true,
      message: 'MANAGER.COLLECT_FEE_PAYMENT_MODES',
      data: MANAGER_COLLECT_FEE_PAYMENT_MODES,
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async validateCoupon(
    libraryId: string | undefined,
    query: ManagerCollectFeeValidateCouponQueryDto,
  ): Promise<ApiSuccess<ManagerCollectFeeCouponValidationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (query.memberId) this.assertUuid(query.memberId, 'memberId');
    if (query.branchId) this.assertUuid(query.branchId, 'branchId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.validateCoupon(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.COLLECT_FEE_COUPON_VALID',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceCollectFeeTransactionFailedException();
    }
  }

  async collectFee(
    libraryId: string | undefined,
    dto: CreateManagerCollectFeeDto,
  ): Promise<ApiSuccess<ManagerCollectFeeReceiptDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.collectFee(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.FEE_COLLECTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceCollectFeeTransactionFailedException();
    }
  }
}
