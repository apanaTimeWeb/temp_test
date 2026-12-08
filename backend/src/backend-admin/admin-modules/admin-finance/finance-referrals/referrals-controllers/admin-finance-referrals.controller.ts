// RESPONSIBILITY: Query & command controllers for finance referrals (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_FINANCE_REFERRALS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import {
  AdminFinanceReferralCreateDto,
  AdminFinanceReferralVoucherCreateDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-dto/admin-finance-referrals.dto.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';

@ApiTags('Admin Finance - Referrals')
@Controller('api/v1/admin/finance/referrals')
export class AdminFinanceReferralsQueryController {
  constructor(private readonly service: AdminFinanceReferralsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'List member referral accounts' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listReferrals(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain[]>> {
    return this.service.listReferrals(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Referrals')
@Controller('api/v1/admin/finance/referrals')
export class AdminFinanceReferralsCommandController {
  constructor(private readonly service: AdminFinanceReferralsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'Create a member referral bonus record' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createReferral(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminFinanceReferralCreateDto,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain>> {
    return this.service.createReferral(gymId, body);
  }

  @Post(':id/vouchers')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFERRALS_RATE_TIER)
  @ApiOperation({ summary: 'Redeem referral bonus balance into a payout voucher' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  issueVoucher(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceReferralVoucherCreateDto,
  ): Promise<ApiSuccess<AdminFinanceReferralVoucherDomain>> {
    return this.service.issueVoucher(gymId, id, body);
  }
}
