// RESPONSIBILITY: Thin command controller for referral bonuses with actor scope, idempotency, and Swagger.
// FLOW: HTTP POST|PATCH|DELETE -> ManagerMembersReferralBonusCommandController -> ManagerMembersReferralBonusService

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ReverseManagerReferralVoucherDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerReferralActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Referral Bonus')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-referral-bonus')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusCommandController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a referral bonus entry for a referring member' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Referral bonus created envelope' })
  createReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerReferralBonusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.createReferralBonus(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Approve and redeem a referral bonus payout' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Referral payout voucher issued envelope' })
  approveReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ApproveManagerReferralBonusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.approveReferralBonus(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/vouchers/:voucherId/reverse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Reverse an issued referral payout voucher with balanced reversing journal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'voucherId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Referral payout voucher reversed envelope' })
  reverseReferralVoucher(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('voucherId', new ParseUUIDPipe()) voucherId: string,
    @Body() dto: ReverseManagerReferralVoucherDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.reverseReferralVoucher(libraryId, id, voucherId, dto.reason, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete a referral bonus record' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Referral bonus deleted envelope' })
  deleteReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteReferralBonus(libraryId, id, extractVerifiedActor(req));
  }
}
