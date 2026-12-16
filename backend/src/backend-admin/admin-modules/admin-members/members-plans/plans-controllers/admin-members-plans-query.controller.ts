// RESPONSIBILITY: Query & command controllers for membership plans (Rule 48).
// FLOW: HTTP request -> AdminMembersPlansQueryController -> AdminMembersPlansService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import { AdminMembersPlansListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

@ApiTags('Admin Members - Plans')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansQueryController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'List membership plans for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listPlans(
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMembersPlansListQueryDto = new AdminMembersPlansListQueryDto(),
  ): Promise<ApiSuccess<AdminMembersPlanDomain[]> | unknown> {
    const res = await this.service.listPlans(
      libraryId,
      query.status,
      query.page,
      query.limit,
      query.search,
    );
    if (query.format === 'rag') {
      return mapAdminMembersPlansListToRag(res.data);
    }
    return res;
  }

  @Get('pricing-rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Get shift multiplier & tenure discount pricing rules for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  getPricingRules(@AdminTenantId() libraryId?: string): Promise<ApiSuccess<AdminMembersPricingRulesDomain | null>> {
    return this.service.getPricingRules(libraryId);
  }
}
