// RESPONSIBILITY: Service orchestrating member refund requests and disbursements.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { AdminFinanceRefundDomain } from '../refunds-domain/admin-finance-refunds.domain.ts';
import { AdminFinanceRefundCreateDto, AdminFinanceRefundStatusDto } from '../refunds-dto/admin-finance-refunds.dto.ts';
import {
  AdminFinanceRefundsDatabaseUnavailableException,
  AdminFinanceRefundsNotFoundException,
  AdminFinanceRefundsTransactionFailedException,
  AdminFinanceRefundsValidationException,
} from '../refunds-exceptions/admin-finance-refunds.exceptions.ts';
import { AdminFinanceRefundsRepository } from '../refunds-repositories/admin-finance-refunds.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AdminFinanceRefundsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceRefundsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminFinanceRefundsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceRefundsDatabaseUnavailableException();
    return this.dataSource;
  }

  async listRefunds(gymId?: string, branchId?: string): Promise<ApiSuccess<AdminFinanceRefundDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listByGymId(ds.manager, validGymId, validBranchId);
      return { success: true, message: 'ADMIN.FINANCE_REFUNDS_LISTED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }

  async createRefund(gymId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceRefundsValidationException('Invalid refund payload');
    const dto = plainToInstance(AdminFinanceRefundCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceRefundsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const created = await this.repository.createRefund(ds.manager, {
        gymId: validGymId,
        branchId: dto.branchId.toLowerCase(),
        memberId: dto.memberId.toLowerCase(),
        paymentId: dto.paymentId?.toLowerCase() ?? null,
        securityDepositId: dto.securityDepositId?.toLowerCase() ?? null,
        exitDate: dto.exitDate?.slice(0, 10) ?? null,
        depositHeldMinor: dto.depositHeldMinor ?? 0,
        deductionAmountMinor: dto.deductionAmountMinor ?? 0,
        refundAmountMinor: dto.refundAmountMinor,
        currency: dto.currency ?? 'INR',
        reason: dto.reason.trim(),
        paymentMethod: dto.paymentMethod?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.FINANCE_REFUND_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }

  async updateStatus(gymId: string | undefined, refundId: string, rawInput: unknown): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(refundId, 'refundId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceRefundsValidationException('Invalid refund status payload');
    const dto = plainToInstance(AdminFinanceRefundStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceRefundsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateStatus(ds.manager, validGymId, validId, {
        status: dto.status,
        processedBy: dto.processedBy?.trim() ?? null,
        rejectionReason: dto.rejectionReason?.trim() ?? null,
      });
      if (!updated) throw new AdminFinanceRefundsNotFoundException();
      return { success: true, message: 'ADMIN.FINANCE_REFUND_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }
}
