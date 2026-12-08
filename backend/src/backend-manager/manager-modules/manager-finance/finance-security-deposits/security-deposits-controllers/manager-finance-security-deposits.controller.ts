// RESPONSIBILITY: Query & Command controllers for manager security deposits (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsCommandController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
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

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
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
