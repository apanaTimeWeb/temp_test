// RESPONSIBILITY: Query controller for manager referral bonus (Rule 48).
// FLOW: HTTP request -> ManagerMembersReferralBonusQueryController -> ManagerMembersReferralBonusService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersReferralBonusListToRag } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.js';
import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import { ManagerReferralBonusListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';

@ApiTags('Manager Members - Referral Bonus')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusQueryController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List referral bonus records for members' })
  async listReferrals(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]>> {
    const result = await this.service.listReferrals(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerMembersReferralBonusListToRag(result) as ApiSuccess<ManagerReferralBonusDomain[]>;
    }
    return result;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch members eligible for referral credits' })
  listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ) {
    return this.service.listMemberOptions(libraryId, query.branchId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export referral bonus ledger as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
