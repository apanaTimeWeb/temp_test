// RESPONSIBILITY: Command controller for manager referral bonus (Rule 48).
// FLOW: HTTP request -> ManagerMembersReferralBonusCommandController -> ManagerMembersReferralBonusService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';

@ApiTags('Manager Members - Referral Bonus')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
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
  createReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.createReferralBonus(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Approve and redeem a referral bonus payout' })
  approveReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: ApproveManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.approveReferralBonus(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete a referral bonus record' })
  deleteReferralBonus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteReferralBonus(libraryId, id);
  }
}
