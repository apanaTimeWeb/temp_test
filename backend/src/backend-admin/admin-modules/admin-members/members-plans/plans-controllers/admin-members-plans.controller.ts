// RESPONSIBILITY: Query & command controllers for membership plans (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import type { AdminMembersPlanDomain } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import { AdminMembersPlanCreateDto, AdminMembersPlanUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

@ApiTags('Admin Members - Plans')
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansQueryController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'List membership plans for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listPlans(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminMembersPlanDomain[]>> {
    return this.service.listPlans(gymId);
  }
}

@ApiTags('Admin Members - Plans')
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansCommandController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Create a membership plan' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPlan(
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deletePlan(gymId, id);
  }
}
