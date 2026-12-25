// RESPONSIBILITY: Command controller for membership plans and pricing rules mutations (Rule 48).
// FLOW: HTTP request -> AdminMembersPlansCommandController -> AdminMembersPlansService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import { AdminMembersPlanCreateDto, AdminMembersPlanUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPricingRulesUpsertDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans-pricing-rules.dto.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

@ApiTags('Admin Members - Plans')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-plans')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansCommandController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pricing rules saved' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid pricing rules payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @Put('pricing-rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Upsert tenant pricing rules (shift multipliers, tenure discounts, add-on fees)' })
  upsertPricingRules(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMembersPricingRulesUpsertDto,
  ): Promise<ApiSuccess<AdminMembersPricingRulesDomain>> {
    return this.service.upsertPricingRules(libraryId, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Membership plan created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid plan payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate plan name' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Create a membership plan' })
  createPlan(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMembersPlanCreateDto,
  ): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    return this.service.createPlan(libraryId, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Membership plan updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid plan payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate plan name' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Update a membership plan' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updatePlan(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMembersPlanUpdateDto,
  ): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    return this.service.updatePlan(libraryId, id, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Membership plan soft-deleted' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a membership plan' })
  @ApiParam({ name: 'id', format: 'uuid' })
  deletePlan(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deletePlan(libraryId, id, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
