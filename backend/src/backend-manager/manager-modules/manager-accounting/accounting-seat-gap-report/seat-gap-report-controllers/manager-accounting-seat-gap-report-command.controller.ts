// RESPONSIBILITY: Command controller for manager seat gap report status mutations (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP PATCH -> ManagerAccountingSeatGapReportCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_SEAT_GAP_WRITE_TIER } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { UpdateManagerSeatGapStatusDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-dto/manager-accounting-seat-gap-report.dto.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerSeatGapActorContext } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerSeatGapActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Accounting - Seat Gap Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:accounting-seat-gap-report')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/seat-gap-report')
export class ManagerAccountingSeatGapReportCommandController {
  constructor(private readonly service: ManagerAccountingSeatGapReportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', description: 'Shift or seat UUID' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_WRITE_TIER)
  @ApiOperation({ summary: 'Toggle maintenance vs vacant status for a seat gap entry' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Status updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID or status payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Shift or seat not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Occupied/expiring seat cannot be toggled' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerSeatGapStatusDto,
  ): Promise<ApiSuccess<{ id: string; status: 'vacant' | 'maintenance' }>> {
    return this.service.updateStatus(libraryId, id, dto.status, extractVerifiedActor(req));
  }
}
