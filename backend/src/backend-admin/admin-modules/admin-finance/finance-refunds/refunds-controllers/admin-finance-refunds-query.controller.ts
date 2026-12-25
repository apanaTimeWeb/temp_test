// RESPONSIBILITY: Query controller for listing member refunds with optional RAG projection (Rule 48).
// FLOW: HTTP request -> AdminFinanceRefundsQueryController -> AdminFinanceRefundsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_FINANCE_REFUNDS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';
import { AdminFinanceRefundsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-dto/admin-finance-refunds.dto.js';
import { mapAdminFinanceRefundsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds-rag.mapper.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';

@ApiTags('Admin Finance - Refunds')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-refunds')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/refunds')
export class AdminFinanceRefundsQueryController {
  constructor(private readonly service: AdminFinanceRefundsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'List member refunds' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Refunds listed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  async listRefunds(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminFinanceRefundsListQueryDto = new AdminFinanceRefundsListQueryDto(),
  ): Promise<ApiSuccess<AdminFinanceRefundDomain[]> | unknown> {
    const res = await this.service.listRefunds(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.status,
      query.page,
      query.limit,
      query.search,
      query.dateFrom,
      query.dateTo,
    );
    return query.format === 'rag' ? mapAdminFinanceRefundsListToRag(res) : res;
  }
}
