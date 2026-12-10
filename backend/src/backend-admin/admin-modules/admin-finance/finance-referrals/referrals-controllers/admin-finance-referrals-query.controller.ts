// RESPONSIBILITY: Query & command controllers for finance referrals (Rule 48).
// FLOW: HTTP request -> AdminFinanceReferralsQueryController -> AdminFinanceReferralsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';
import { ADMIN_FINANCE_REFERRALS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import {
  AdminFinanceReferralCreateDto,
  AdminFinanceReferralVoucherCreateDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-dto/admin-finance-referrals.dto.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';

@ApiTags('Admin Finance - Referrals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/referrals')
export class AdminFinanceReferralsQueryController {
  constructor(private readonly service: AdminFinanceReferralsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'List member referral accounts' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listReferrals(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain[]> | unknown> {
    const res = await this.service.listReferrals(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
    return format === 'rag' ? mapAdminFinanceReferralsListToRag(res.data) : res;
  }
}
