// RESPONSIBILITY: Query & command controllers for security deposits (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER } from '../security-deposits-constants/admin-finance-security-deposits.constants.ts';
import type { AdminFinanceSecurityDepositDomain } from '../security-deposits-domain/admin-finance-security-deposits.domain.ts';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '../security-deposits-dto/admin-finance-security-deposits.dto.ts';
import { AdminFinanceSecurityDepositsService } from '../security-deposits-services/admin-finance-security-deposits.service.ts';

@ApiTags('Admin Finance - Security Deposits')
@Controller('api/v1/admin/finance/security-deposits')
export class AdminFinanceSecurityDepositsQueryController {
  constructor(private readonly service: AdminFinanceSecurityDepositsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'List member security deposits' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listDeposits(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain[]>> {
    return this.service.listDeposits(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Security Deposits')
@Controller('api/v1/admin/finance/security-deposits')
export class AdminFinanceSecurityDepositsCommandController {
  constructor(private readonly service: AdminFinanceSecurityDepositsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Collect a refundable security deposit' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createDeposit(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminFinanceSecurityDepositCreateDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    return this.service.createDeposit(gymId, body);
  }

  @Patch(':id/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Refund or forfeit a held security deposit' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  settleDeposit(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceSecurityDepositSettleDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    return this.service.settleDeposit(gymId, id, body);
  }
}
