// RESPONSIBILITY: Command controller for manager QR attendance scanner (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST -> ManagerAttendanceQrScannerCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_QR_SCANNER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import { ManagerAttendanceQrScannerService } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-services/manager-attendance-qr-scanner.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ManagerQrScannerActorContext } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerQrScannerActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Attendance - QR Scanner')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:attendance-qr-scanner')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/qr-scanner')
export class ManagerAttendanceQrScannerCommandController {
  constructor(private readonly service: ManagerAttendanceQrScannerService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('scan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Process a member QR scan for check-in or check-out' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Scan processed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Early shift, inactive member, or invalid checkout' })
  processScan(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Verify and process a member QR scan for check-in or check-out' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Scan verified and processed' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Early shift, inactive member, or invalid checkout' })
  verifyScan(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(libraryId, dto, extractVerifiedActor(req));
  }
}
