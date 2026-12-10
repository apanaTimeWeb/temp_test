// RESPONSIBILITY: Query & command controllers for auto-suspend (Rule 48).
// FLOW: HTTP request -> AdminFinanceAutoSuspendCommandController -> AdminFinanceAutoSuspendService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';
import { ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';

@ApiTags('Admin Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/auto-suspend')
export class AdminFinanceAutoSuspendCommandController {
  constructor(private readonly service: AdminFinanceAutoSuspendService) {}

  @Put('rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Update branch auto-suspend policy' })
  @ApiHeader({ name: 'x-library-id', required: true })
  upsertRule(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceAutoSuspendUpsertDto,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.upsertRule(libraryId, payload);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('execute/:branchId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Execute auto-suspend rule for a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  executeRun(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('branchId') branchId: string,
  ): Promise<ApiSuccess<{ suspendedCount: number }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId) ?? branchId;
    return this.service.executeRun(libraryId, authorizedBranchId);
  }
}
