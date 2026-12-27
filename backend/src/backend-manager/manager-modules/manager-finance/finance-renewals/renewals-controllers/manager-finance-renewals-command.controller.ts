// RESPONSIBILITY: Thin command controller for renewals with verified actor context and idempotency (Rule 48, 103).
// FLOW: HTTP POST -> ManagerFinanceRenewalsCommandController -> ManagerFinanceRenewalsService -> ApiSuccess envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, SetMetadata, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerFinanceRenewalsCsvHashInterceptor } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals-csv-hash.interceptor.js';
import {
  MANAGER_RENEWALS_LIMITS,
  MANAGER_RENEWALS_RATE_TIERS,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  BulkNotifyManagerRenewalsDto,
  RenewManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import type { RenewalBulkNotifyResult } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-bulk-notify.helper.js';
import type { RenewalCsvImportResult } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-import.helper.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerRenewalsActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Renewals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-renewals')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsCommandController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Renew a member subscription, extend expiry, and issue payment receipt' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Renewal receipt envelope' })
  renewMember(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RenewManagerMemberDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceRenewalResultDomain>> {
    return this.service.renewMember(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('release-seats/auto')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release seats for members overdue beyond the 3-day grace period' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Released seat count and member IDs' })
  autoReleaseSeats(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    return this.service.autoReleaseSeats(libraryId, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/release-seat')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release seat assigned to an overdue member' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Released seat confirmation envelope' })
  releaseSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    return this.service.releaseSeat(libraryId, id, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reminder')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Trigger and log a renewal reminder for a member' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Reminder confirmation envelope' })
  sendReminder(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ memberId: string; sent: boolean }>> {
    return this.service.sendReminder(libraryId, id, extractVerifiedActor(req));
  }

  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MANAGER_RENEWALS_LIMITS.IMPORT_MAX_BYTES } }),
    ManagerFinanceRenewalsCsvHashInterceptor,
    IdempotencyInterceptor,
  )
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe CSV import retries' })
  @ApiConsumes('multipart/form-data')
  @Post('import-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Bulk import renewal updates via CSV (max 2 MB, 500 rows)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV import summary envelope' })
  importCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @UploadedFile() file: { buffer?: Buffer; size?: number } | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<RenewalCsvImportResult>> {
    return this.service.importCsv(libraryId, file, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('bulk-notify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Queue bulk SMS or Email renewal notices into notifications and outbox' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Bulk notification queue summary' })
  bulkNotify(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: BulkNotifyManagerRenewalsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<RenewalBulkNotifyResult>> {
    return this.service.bulkNotify(libraryId, dto, extractVerifiedActor(req));
  }
}
