// RESPONSIBILITY: Command controller handling daily cash settlement creation, approval, and discrepancy flagging (Rule 48, Rule 103).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> IdempotencyInterceptor -> AdminAccountingDailySettlementCommandController -> Service

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import { AdminAccountingDailySettlementCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-create.dto.js';
import { AdminAccountingDailySettlementVerifyDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-verify.dto.js';
import { AdminDailySettlementStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

@ApiTags('Admin Accounting - Daily Settlement')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:accounting-daily-settlement')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@UseInterceptors(IdempotencyInterceptor)
@Controller(['api/v1/admin/accounting/daily-settlement', 'api/v1/admin/accounts/daily-settlements'])
export class AdminAccountingDailySettlementCommandController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Submit a daily branch cash settlement' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Daily branch cash settlement created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Authorized branch not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate settlement conflict.' })
  createSettlement(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminAccountingDailySettlementCreateDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createSettlement(libraryId, payload, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @Patch(':id/verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Approve or flag discrepancy on a settlement' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Settlement verified.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Settlement not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Settlement already approved.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  verifySettlement(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(libraryId, id, body, tenantContext?.branchId, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Approve a pending daily cash settlement' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Settlement approved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Settlement not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Settlement already approved.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  approveSettlement(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(libraryId, id, { ...body, status: AdminDailySettlementStatus.APPROVED }, tenantContext?.branchId, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @Patch(':id/flag-discrepancy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Flag cash discrepancy on a daily cash settlement' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Settlement discrepancy flagged.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Settlement not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Settlement already approved.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  flagDiscrepancy(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(libraryId, id, { ...body, status: AdminDailySettlementStatus.DISCREPANCY_FLAGGED }, tenantContext?.branchId, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }
}
