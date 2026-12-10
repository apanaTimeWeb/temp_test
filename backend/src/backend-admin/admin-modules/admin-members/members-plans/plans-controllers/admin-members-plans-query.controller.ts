// RESPONSIBILITY: Query & command controllers for membership plans (Rule 48).
// FLOW: HTTP request -> AdminMembersPlansQueryController -> AdminMembersPlansService -> response envelope

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import { AdminMembersPlanCreateDto, AdminMembersPlanUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersPlanDomain } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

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
  @ApiQuery({ name: 'format', required: false })
  async listPlans(
    @AdminTenantId() libraryId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminMembersPlanDomain[]> | unknown> {
    const res = await this.service.listPlans(libraryId);
    if (format === 'rag') {
      return mapAdminMembersPlansListToRag(res.data);
    }
    return res;
  }
}
