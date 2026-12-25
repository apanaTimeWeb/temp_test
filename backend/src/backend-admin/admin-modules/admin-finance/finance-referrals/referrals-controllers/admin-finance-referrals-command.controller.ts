// RESPONSIBILITY: Thin command controller for finance referrals & vouchers with verified actor context and idempotency.
// FLOW: HTTP request -> AdminFinanceReferralsCommandController -> service -> ApiSuccess

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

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
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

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
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-referrals')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/referrals')
export class AdminFinanceReferralsCommandController {
  constructor(private readonly service: AdminFinanceReferralsService) {}

  @Post()
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'Create a member referral bonus record' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Referral created and double-entry ledger posted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referrer member not found' })
  createReferral(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceReferralCreateDto,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createReferral(libraryId, payload, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Post(':id/vouchers')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'Redeem referral bonus balance into a payout voucher' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Voucher issued and ledger posted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referral account not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Insufficient referral balance' })
  issueVoucher(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminFinanceReferralVoucherCreateDto,
  ): Promise<ApiSuccess<AdminFinanceReferralVoucherDomain>> {
    return this.service.issueVoucher(libraryId, id, body, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Delete(':id')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an unredeemed referral and reverse bonus ledger & points' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Referral soft-deleted and bonus reversed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referral account not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Referral has redeemed bonus or issued vouchers' })
  deleteReferral(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean; reversedBonusMinor: string }>> {
    return this.service.deleteReferral(libraryId, id, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
