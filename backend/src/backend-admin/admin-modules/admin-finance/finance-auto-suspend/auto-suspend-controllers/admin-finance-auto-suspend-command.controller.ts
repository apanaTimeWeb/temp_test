// RESPONSIBILITY: Thin command controller for finance auto-suspend with verified actor context and idempotency.
// FLOW: HTTP request -> AdminFinanceAutoSuspendCommandController -> service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';

@ApiTags('Admin Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:finance-auto-suspend')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/auto-suspend')
export class AdminFinanceAutoSuspendCommandController {
  constructor(private readonly service: AdminFinanceAutoSuspendService) {}

  @Put('rules')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Update branch auto-suspend policy' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Auto-suspend rule saved' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Rule conflict' })
  upsertRule(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminFinanceAutoSuspendUpsertDto,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.upsertRule(libraryId, payload, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Post('execute/:branchId')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Execute auto-suspend rule for a branch' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Auto-suspend executed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  executeRun(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('branchId', ParseUUIDPipe) branchId: string,
  ): Promise<ApiSuccess<{ suspendedCount: number }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId) ?? branchId;
    return this.service.executeRun(libraryId, authorizedBranchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Patch('members/:memberId/restore')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'Restore a suspended member back to ACTIVE access' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'memberId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Suspended member restored to ACTIVE' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid member UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Member is not in SUSPENDED status' })
  restoreMember(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.restoreMember(libraryId, memberId, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
