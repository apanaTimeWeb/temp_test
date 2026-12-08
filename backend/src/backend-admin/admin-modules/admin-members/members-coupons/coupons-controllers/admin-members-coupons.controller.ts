// RESPONSIBILITY: Query & command controllers for member coupons (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_COUPONS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

@ApiTags('Admin Members - Coupons')
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsQueryController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'List discount coupons for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listCoupons(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminMembersCouponDomain[]>> {
    return this.service.listCoupons(gymId);
  }
}

@ApiTags('Admin Members - Coupons')
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsCommandController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Create a discount coupon' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createCoupon(
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteCoupon(gymId, id);
  }
}
