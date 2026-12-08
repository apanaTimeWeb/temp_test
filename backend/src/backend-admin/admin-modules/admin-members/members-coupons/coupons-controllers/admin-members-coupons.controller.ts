// RESPONSIBILITY: Query & command controllers for member coupons (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_COUPONS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

@ApiTags('Admin Members - Coupons')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsQueryController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'List discount coupons for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listCoupons(@AdminTenantId() gymId?: string): Promise<ApiSuccess<AdminMembersCouponDomain[]>> {
    return this.service.listCoupons(gymId);
  }
}

@ApiTags('Admin Members - Coupons')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsCommandController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Create a discount coupon' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createCoupon(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminMembersCouponCreateDto,
  ): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    return this.service.createCoupon(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Update coupon status or limits' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateCoupon(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersCouponUpdateDto,
  ): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    return this.service.updateCoupon(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a discount coupon' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteCoupon(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteCoupon(gymId, id);
  }
}
