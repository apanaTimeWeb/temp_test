// RESPONSIBILITY: Thin query controller for finance payments with RAG PII redaction.
// FLOW: HTTP request -> AdminFinancePaymentsQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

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

import {
  ADMIN_FINANCE_PAYMENT_MODE_VALUES,
  ADMIN_FINANCE_PAYMENT_STATUS_VALUES,
  ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES,
  ADMIN_FINANCE_PAYMENTS_RATE_TIER,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import { AdminFinancePaymentsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

@ApiTags('Admin Finance - Payments')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-payments')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsQueryController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'List member fee payments' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ADMIN_FINANCE_PAYMENT_STATUS_VALUES })
  @ApiQuery({ name: 'mode', required: false, enum: ADMIN_FINANCE_PAYMENT_MODE_VALUES })
  @ApiQuery({ name: 'format', required: false, enum: ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated member payments returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async listPayments(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminFinancePaymentsListQueryDto = new AdminFinancePaymentsListQueryDto(),
  ): Promise<ApiSuccess<AdminFinancePaymentDomain[]> | unknown> {
    const res = await this.service.listPayments(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.status,
      query.mode,
      query.page,
      query.limit,
      query.search,
    );
    return query.format === 'rag' ? mapAdminFinancePaymentsListToRag(res) : res;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'List branch members for manual fee payment selector' })
  listMemberOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.listMemberOptions(libraryId, resolveAuthorizedBranchId(tenantContext, branchId), search);
  }

  @Get('fines-waivers')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'Audit manager-assessed fines and partial/full waivers' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Fines and waivers overview returned' })
  listFinesAndWaivers(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ) {
    return this.service.listFinesAndWaivers(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, branchId),
    );
  }
}
