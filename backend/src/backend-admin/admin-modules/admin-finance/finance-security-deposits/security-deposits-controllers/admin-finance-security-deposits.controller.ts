// RESPONSIBILITY: Query & command controllers for security deposits (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';

@ApiTags('Admin Finance - Security Deposits')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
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
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain[]>> {
    return this.service.listDeposits(gymId, branchId);
  }
}

@ApiTags('Admin Finance - Security Deposits')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/finance/security-deposits')
export class AdminFinanceSecurityDepositsCommandController {
  constructor(private readonly service: AdminFinanceSecurityDepositsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Collect a refundable security deposit' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createDeposit(
    @AdminTenantId() gymId: string | undefined,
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
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceSecurityDepositSettleDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    return this.service.settleDeposit(gymId, id, body);
  }
}
