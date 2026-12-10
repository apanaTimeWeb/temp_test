// RESPONSIBILITY: Query & command controllers for finance payments (Rule 48).
// FLOW: HTTP request -> AdminFinancePaymentsCommandController -> AdminFinancePaymentsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import { ADMIN_FINANCE_PAYMENTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import { AdminFinancePaymentCreateDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

@ApiTags('Admin Finance - Payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsCommandController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Record a member fee payment' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPayment(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinancePaymentCreateDto,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createPayment(libraryId, payload, tenantContext?.actorId);
  }

  @Patch(':id/reverse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Reverse a payment receipt' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  reversePayment(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    return this.service.reversePayment(libraryId, id, tenantContext?.branchId);
  }
}
