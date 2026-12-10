// RESPONSIBILITY: Query & command controllers for member coupons (Rule 48).
// FLOW: HTTP request -> AdminMembersCouponsQueryController -> AdminMembersCouponsService -> response envelope

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';
import { ADMIN_MEMBERS_COUPONS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

@ApiTags('Admin Members - Coupons')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsQueryController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'List discount coupons for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'format', required: false })
  async listCoupons(
    @AdminTenantId() libraryId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminMembersCouponDomain[]> | unknown> {
    const res = await this.service.listCoupons(libraryId);
    if (format === 'rag') {
      return mapAdminMembersCouponsListToRag(res.data);
    }
    return res;
  }
}
