// RESPONSIBILITY: Thin command controller for fine waive & collect with verified actor context and idempotency (Rule 48, 103).
// FLOW: HTTP PATCH/POST -> ManagerFinanceFinesPaymentsCommandController -> ManagerFinanceFinesPaymentsService -> ApiSuccess envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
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
import { MANAGER_FINES_PAYMENTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  CollectManagerFineDto,
  CreateManagerFineDto,
  SetManagerFineRenewalFlagDto,
  WaiveManagerFineDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';
import { ManagerFinanceFinesPaymentsService } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type { ManagerFinesActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerFinesActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Fines & Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-fines-payments')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/fines-payments')
export class ManagerFinanceFinesPaymentsCommandController {
  constructor(private readonly service: ManagerFinanceFinesPaymentsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Issue a new manual fine to a member' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Created fine envelope' })
  createFine(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerFineDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.createFine(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/renewal-flag')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Persist add-to-next-renewal flag on an open fine' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated fine envelope' })
  setAddToRenewal(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SetManagerFineRenewalFlagDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.setAddToRenewal(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/waive')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Waive a member fine partially or in full' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated fine envelope' })
  waiveFine(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: WaiveManagerFineDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.waiveFine(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/collect')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Collect a fine and link payment receipt' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Collected fine envelope with linked receipt' })
  collectFine(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CollectManagerFineDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    return this.service.collectFine(libraryId, id, dto, extractVerifiedActor(req));
  }
}
