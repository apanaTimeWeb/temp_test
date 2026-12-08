// RESPONSIBILITY: Query & Command controllers for manager referral bonus (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerMembersReferralBonusListToRag } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ManagerReferralBonusListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

@ApiTags('Manager Members - Referral Bonus')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusQueryController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List referral bonus records for members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listReferrals(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]>> {
    return this.service.listReferrals(gymId, query.branchId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export referral bonus ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query.branchId);
  }
}

@ApiTags('Manager Members - Referral Bonus')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusCommandController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a referral bonus entry for a referring member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createReferralBonus(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.createReferralBonus(gymId, dto);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Approve and redeem a referral bonus payout' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  approveReferralBonus(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: ApproveManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    return this.service.approveReferralBonus(gymId, id, dto);
  }
}
