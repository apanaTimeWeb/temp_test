// RESPONSIBILITY: Query & Command controllers for manager security deposits (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_SECURITY_DEPOSITS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import {
  DeductManagerSecurityDepositDto,
  ManagerSecurityDepositsQueryDto,
  RefundManagerSecurityDepositDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';

@ApiTags('Manager Finance - Security Deposits')
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsQueryController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member security deposits and refund balances' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listDeposits(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain[]>> {
    return this.service.listDeposits(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export security deposits ledger as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Finance - Security Deposits')
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsCommandController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @Post(':id/deduct')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Record a deduction against a security deposit' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  deductDeposit(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: DeductManagerSecurityDepositDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    return this.service.deductDeposit(gymId, id, dto);
  }

  @Post(':id/refund')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Refund remaining security deposit balance and create refund record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  refundDeposit(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: RefundManagerSecurityDepositDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    return this.service.refundDeposit(gymId, id, dto);
  }
}
