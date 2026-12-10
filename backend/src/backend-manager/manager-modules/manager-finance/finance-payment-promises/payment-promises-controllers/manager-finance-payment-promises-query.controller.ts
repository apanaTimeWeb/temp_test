// RESPONSIBILITY: Query & Command controllers for manager payment promises (Rule 48).
// FLOW: HTTP request -> ManagerFinancePaymentPromisesQueryController -> ManagerFinancePaymentPromisesService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinancePaymentPromisesListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises-rag.mapper.js';
import { MANAGER_PAYMENT_PROMISES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  CreateManagerPaymentPromiseDto,
  ManagerPaymentPromisesQueryDto,
  UpdateManagerPaymentPromiseDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';
import { ManagerFinancePaymentPromisesService } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinancePaymentPromiseDomain } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';

@ApiTags('Manager Finance - Payment Promises')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/payment-promises')
export class ManagerFinancePaymentPromisesQueryController {
  constructor(private readonly service: ManagerFinancePaymentPromisesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member payment promises (PTPs)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listPromises(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain[]>> {
    return this.service.listPromises(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export payment promises ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
