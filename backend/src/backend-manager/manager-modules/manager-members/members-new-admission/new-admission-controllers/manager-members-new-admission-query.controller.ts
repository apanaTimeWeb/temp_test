// RESPONSIBILITY: Query controller for manager new member admission (Rule 48).
// FLOW: HTTP request -> ManagerMembersNewAdmissionQueryController -> ManagerMembersNewAdmissionService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionOptionsQueryDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';

@ApiTags('Manager Members - New Admission')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionQueryController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for new member admission' })
  getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
  ): Promise<ApiSuccess<{ branchId: string | null; branchName: string | null }>> {
    return this.service.getBranchContext(libraryId);
  }

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get admission dropdown options (plans, shifts, available seats, available lockers)' })
  async getOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNewAdmissionOptionsQueryDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain>> {
    const result = await this.service.getOptions(libraryId, query.branchId);
    if (query.format === 'rag') {
      return mapManagerMembersNewAdmissionListToRag(result) as ApiSuccess<ManagerNewAdmissionOptionsDomain>;
    }
    return result;
  }

  @Get('coupons/validate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Validate an active discount coupon for new member admission in the selected branch' })
  validateCoupon(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNewAdmissionValidateCouponQueryDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionCouponValidationDomain>> {
    return this.service.validateCoupon(libraryId, query);
  }
}
