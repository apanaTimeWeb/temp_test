// RESPONSIBILITY: Query controller for manager QR attendance scanner (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAttendanceQrScannerQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_QR_SCANNER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import { ManagerQrScannerRecentQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import { mapManagerAttendanceQrScannerListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner-rag.mapper.js';
import { ManagerAttendanceQrScannerService } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-services/manager-attendance-qr-scanner.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ManagerQrScannerActorContext } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerQrScannerActorContext {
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
export class ManagerAttendanceQrScannerQueryController {
  constructor(private readonly service: ManagerAttendanceQrScannerService) {}

  @Get('recent')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List today recent QR check-in/check-out scans' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated recent QR scans' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listRecentScans(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerQrScannerRecentQueryDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain[]> | unknown> {
    const res = await this.service.listRecentScans(libraryId, query.branchId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAttendanceQrScannerListToRag(res) : res;
  }
}
