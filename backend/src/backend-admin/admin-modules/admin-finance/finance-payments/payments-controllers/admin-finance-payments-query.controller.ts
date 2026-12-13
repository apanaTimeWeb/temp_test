// RESPONSIBILITY: Query & command controllers for finance payments (Rule 48).
// FLOW: HTTP request -> AdminFinancePaymentsQueryController -> AdminFinancePaymentsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import { ADMIN_FINANCE_PAYMENTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import { AdminFinancePaymentsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

@ApiTags('Admin Finance - Payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/payments')
export class AdminFinancePaymentsQueryController {
  constructor(private readonly service: AdminFinancePaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_PAYMENTS_RATE_TIER)
  @ApiOperation({ summary: 'List member fee payments' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'mode', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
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
    return query.format === 'rag' ? mapAdminFinancePaymentsListToRag(res.data) : res;
  }
}
