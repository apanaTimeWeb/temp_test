// RESPONSIBILITY: Command controller for manager member complaints (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST/PATCH -> ManagerCommunicationComplaintsCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_COMPLAINTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import {
  CreateManagerComplaintDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type { ManagerComplaintActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerComplaintActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Communication - Complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-complaints')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsCommandController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Log a new member complaint' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Complaint submitted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found in tenant scope' })
  createComplaint(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: CreateManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.createComplaint(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', description: 'Complaint UUID' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update, resolve, or escalate a member complaint' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Complaint updated' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Complaint not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  resolveComplaint(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResolveManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.resolveComplaint(libraryId, id, dto, extractVerifiedActor(req));
  }
}
