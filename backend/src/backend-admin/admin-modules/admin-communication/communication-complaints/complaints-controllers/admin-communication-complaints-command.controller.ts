// RESPONSIBILITY: Thin command controller for member complaints with JWT/RBAC and idempotency.
// FLOW: HTTP request -> AdminCommunicationComplaintsCommandController -> service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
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

import { ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import {
  AdminCommunicationComplaintCreateDto,
  AdminCommunicationComplaintUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

@ApiTags('Admin Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:communication-complaints')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/complaints')
export class AdminCommunicationComplaintsCommandController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Submit a new member complaint (supports anonymous)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Complaint created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referenced branch not found in library' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  createComplaint(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationComplaintCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createComplaint(libraryId, scopedBody, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Update complaint resolution status or escalate to HQ' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Complaint status updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Complaint not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  updateStatus(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminCommunicationComplaintUpdateStatusDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    return this.service.updateStatus(libraryId, id, body, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }
}
