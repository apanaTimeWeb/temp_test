// RESPONSIBILITY: Thin command controller for security deposits with verified actor context and idempotency (Rule 48, 103).
// FLOW: HTTP POST -> ManagerFinanceSecurityDepositsCommandController -> ManagerFinanceSecurityDepositsService -> ApiSuccess envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_SECURITY_DEPOSITS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  CreateManagerSecurityDepositDto,
  DeductManagerSecurityDepositDto,
  RefundManagerSecurityDepositDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type { ManagerDepositActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerDepositActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Security Deposits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-security-deposits')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsCommandController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Collect a standalone refundable security deposit' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Created HELD deposit envelope' })
  createDeposit(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerSecurityDepositDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    return this.service.createDeposit(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/deduct')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Record a deduction against a security deposit' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated deposit envelope' })
  deductDeposit(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: DeductManagerSecurityDepositDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    return this.service.deductDeposit(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/refund')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Refund remaining security deposit balance and create refund record' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Refunded deposit envelope' })
  refundDeposit(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RefundManagerSecurityDepositDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    return this.service.refundDeposit(libraryId, id, dto, extractVerifiedActor(req));
  }
}
