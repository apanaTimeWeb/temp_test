// RESPONSIBILITY: Query & command controllers for finance refunds (Rule 48).
// FLOW: HTTP request -> AdminFinanceRefundsCommandController -> AdminFinanceRefundsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinanceRefundsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds-rag.mapper.js';
import { ADMIN_FINANCE_REFUNDS_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';
import { AdminFinanceRefundCreateDto, AdminFinanceRefundStatusDto } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-dto/admin-finance-refunds.dto.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';

@ApiTags('Admin Finance - Refunds')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/refunds')
export class AdminFinanceRefundsCommandController {
  constructor(private readonly service: AdminFinanceRefundsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'Create a refund request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createRefund(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceRefundCreateDto,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createRefund(libraryId, payload);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_REFUNDS_RATE_TIER)
  @ApiOperation({ summary: 'Approve, disburse, or reject a refund' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminFinanceRefundStatusDto,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    return this.service.updateStatus(libraryId, id, body, tenantContext?.branchId, tenantContext?.actorId);
  }
}
