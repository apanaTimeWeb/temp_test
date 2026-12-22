// RESPONSIBILITY: Thin query controller for finance referrals with tenant-tz filters and RAG PII redaction.
// FLOW: HTTP request -> AdminFinanceReferralsQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

import {
  ADMIN_FINANCE_REFERRALS_FORMAT_VALUES,
  ADMIN_FINANCE_REFERRALS_RATE_TIER,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import { AdminFinanceReferralsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-dto/admin-finance-referrals.dto.js';
import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceReferralDomain } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';

@ApiTags('Admin Finance - Referrals')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-referrals')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/referrals')
export class AdminFinanceReferralsQueryController {
  constructor(private readonly service: AdminFinanceReferralsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'List member referral accounts' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ADMIN_FINANCE_REFERRALS_FORMAT_VALUES })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated referrals returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or date range' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async listReferrals(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminFinanceReferralsListQueryDto = new AdminFinanceReferralsListQueryDto(),
  ): Promise<ApiSuccess<AdminFinanceReferralDomain[]> | unknown> {
    const res = await this.service.listReferrals(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.page,
      query.limit,
      query.dateFrom,
      query.dateTo,
      query.search,
    );
    return query.format === 'rag' ? mapAdminFinanceReferralsListToRag(res) : res;
  }
}
