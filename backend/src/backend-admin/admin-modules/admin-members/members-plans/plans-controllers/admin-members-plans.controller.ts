// RESPONSIBILITY: Query & command controllers for membership plans (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import type { AdminMembersPlanDomain } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import { AdminMembersPlanCreateDto, AdminMembersPlanUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

@ApiTags('Admin Members - Plans')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansQueryController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'List membership plans for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listPlans(@AdminTenantId() gymId?: string): Promise<ApiSuccess<AdminMembersPlanDomain[]>> {
    return this.service.listPlans(gymId);
  }
}

@ApiTags('Admin Members - Plans')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansCommandController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Create a membership plan' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPlan(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminMembersPlanCreateDto,
  ): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    return this.service.createPlan(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Update a membership plan' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updatePlan(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersPlanUpdateDto,
  ): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    return this.service.updatePlan(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a membership plan' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deletePlan(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deletePlan(gymId, id);
  }
}
