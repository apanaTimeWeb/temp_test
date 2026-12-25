// RESPONSIBILITY: Command controller for member coupon creation, updates, and soft-deletion (Rule 48).
// FLOW: HTTP request -> AdminMembersCouponsCommandController -> AdminMembersCouponsService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_MEMBERS_COUPONS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

@ApiTags('Admin Members - Coupons')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-coupons')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsCommandController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Coupon created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Coupon code already exists' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Create a discount coupon' })
  createCoupon(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMembersCouponCreateDto,
  ): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    return this.service.createCoupon(libraryId, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or maxUses < usedCount' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Coupon not found' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Update coupon status or limits' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateCoupon(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMembersCouponUpdateDto,
  ): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    return this.service.updateCoupon(libraryId, id, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon soft-deleted' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Coupon not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a discount coupon' })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteCoupon(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteCoupon(libraryId, id, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
