// RESPONSIBILITY: Query & Command controllers for manager referral bonus (Rule 48).
// FLOW: HTTP request -> ManagerMembersReferralBonusQueryController -> ManagerMembersReferralBonusService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersReferralBonusListToRag } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.js';
import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ManagerReferralBonusListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';

@ApiTags('Manager Members - Referral Bonus')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusQueryController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List referral bonus records for members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listReferrals(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]>> {
    return this.service.listReferrals(libraryId, query.branchId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export referral bonus ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query.branchId);
  }
}
