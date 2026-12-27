// RESPONSIBILITY: Query controller for listing security deposits with optional RAG projection (Rule 48).
// FLOW: HTTP request -> AdminFinanceSecurityDepositsQueryController -> AdminFinanceSecurityDepositsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import {
  AdminFinanceSecurityDepositsListQueryDto,
  AdminFinanceSecurityDepositsMembersQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminFinanceSecurityDepositDomain,
  AdminFinanceSecurityDepositMemberOptionDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

@ApiTags('Admin Finance - Security Deposits')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-security-deposits')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/security-deposits')
export class AdminFinanceSecurityDepositsQueryController {
  constructor(private readonly service: AdminFinanceSecurityDepositsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'List member security deposits' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security deposits listed' })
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
  async listDeposits(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminFinanceSecurityDepositsListQueryDto = new AdminFinanceSecurityDepositsListQueryDto(),
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain[]> | unknown> {
    const res = await this.service.listDeposits(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.status,
      query.page,
      query.limit,
      query.search,
      query.dateFrom,
      query.dateTo,
    );
    return query.format === 'rag' ? mapAdminFinanceSecurityDepositsListToRag(res) : res;
  }

  @Get('members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'List member options for security deposit collection picker' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member options listed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'limit', required: false })
  listMemberOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminFinanceSecurityDepositsMembersQueryDto = new AdminFinanceSecurityDepositsMembersQueryDto(),
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositMemberOptionDomain[]>> {
    return this.service.listMemberOptions(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.search,
      query.limit,
    );
  }
}
