// RESPONSIBILITY: Command controller for collecting and settling security deposits (Rule 48).
// FLOW: HTTP request -> AdminFinanceSecurityDepositsCommandController -> AdminFinanceSecurityDepositsService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

@ApiTags('Admin Finance - Security Deposits')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-security-deposits')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/security-deposits')
export class AdminFinanceSecurityDepositsCommandController {
  constructor(private readonly service: AdminFinanceSecurityDepositsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Security deposit collected' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found in branch' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Collect a refundable security deposit' })
  createDeposit(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceSecurityDepositCreateDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createDeposit(libraryId, payload, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security deposit updated or settled' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or deduction exceeds deposit' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Deposit not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Deposit already settled' })
  @Patch(':id/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER)
  @ApiOperation({ summary: 'Record deduction, refund, or forfeit a held security deposit' })
  @ApiParam({ name: 'id', format: 'uuid' })
  settleDeposit(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminFinanceSecurityDepositSettleDto,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    return this.service.settleDeposit(libraryId, id, body, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }
}
