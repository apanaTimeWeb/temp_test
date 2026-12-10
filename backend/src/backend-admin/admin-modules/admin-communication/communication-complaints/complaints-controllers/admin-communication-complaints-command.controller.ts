// RESPONSIBILITY: Query & command controllers for member complaints (Rule 48).
// FLOW: HTTP request -> AdminCommunicationComplaintsCommandController -> AdminCommunicationComplaintsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';
import { ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import {
  AdminCommunicationComplaintCreateDto,
  AdminCommunicationComplaintUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

@ApiTags('Admin Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/communication/complaints', 'communication/complaints'])
export class AdminCommunicationComplaintsCommandController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Submit a new member complaint (supports anonymous)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createComplaint(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationComplaintCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createComplaint(libraryId, scopedBody);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Update complaint resolution status or escalate to HQ' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationComplaintUpdateStatusDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    return this.service.updateStatus(libraryId, id, body, tenantContext?.branchId);
  }
}
