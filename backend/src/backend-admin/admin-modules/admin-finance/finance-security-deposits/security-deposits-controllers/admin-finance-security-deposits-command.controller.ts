// RESPONSIBILITY: Query & command controllers for security deposits (Rule 48).
// FLOW: HTTP request -> AdminFinanceSecurityDepositsCommandController -> AdminFinanceSecurityDepositsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

@ApiTags('Admin Finance - Security Deposits')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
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
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceSecurityDepositCreateDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createDeposit(libraryId, payload, tenantContext?.actorId);
  }

  @Patch(':id/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Refund or forfeit a held security deposit' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  settleDeposit(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceSecurityDepositSettleDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    return this.service.settleDeposit(libraryId, id, body, tenantContext?.branchId);
  }
}
