// RESPONSIBILITY: Query & Command controllers for manager fines and payments (Rule 48).
// FLOW: HTTP request -> ManagerFinanceFinesPaymentsQueryController -> ManagerFinanceFinesPaymentsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceFinesPaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments-rag.mapper.js';
import { MANAGER_FINES_PAYMENTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  CollectManagerFineDto,
  ManagerFinesPaymentsQueryDto,
  WaiveManagerFineDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';
import { ManagerFinanceFinesPaymentsService } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';

@ApiTags('Manager Finance - Fines & Payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/fines-payments')
export class ManagerFinanceFinesPaymentsQueryController {
  constructor(private readonly service: ManagerFinanceFinesPaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member fines and payment statuses' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listFines(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain[]>> {
    return this.service.listFines(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export fines ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
