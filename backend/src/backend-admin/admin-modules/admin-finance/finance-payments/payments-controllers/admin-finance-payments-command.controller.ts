// RESPONSIBILITY: Thin command controller for finance payments with verified actor context and idempotency.
// FLOW: HTTP request -> AdminFinancePaymentsCommandController -> service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_FINANCE_PAYMENTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import { AdminFinancePaymentCreateDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

@ApiTags('Admin Finance - Payments')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-payments')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsCommandController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @Post()
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Record a member fee payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Payment recorded and double-entry ledger posted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Receipt or coupon redemption conflict' })
  createPayment(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinancePaymentCreateDto,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createPayment(libraryId, payload, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Patch(':id/reverse')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Reverse a payment receipt' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payment reversed and compensating ledger journal posted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Payment not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Payment already reversed or non-reversible status' })
  reversePayment(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    return this.service.reversePayment(libraryId, id, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
