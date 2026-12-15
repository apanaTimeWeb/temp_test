// RESPONSIBILITY: Query & command controllers for communication notices (Rule 48).
// FLOW: HTTP request -> AdminCommunicationNoticesCommandController -> AdminCommunicationNoticesService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_COMMUNICATION_NOTICES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import {
  AdminCommunicationNoticeCreateDto,
  AdminCommunicationNoticeUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationNoticeBroadcastDomain,
  AdminCommunicationNoticeDomain,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

@ApiTags('Admin Communication - Notices')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/communication/notices', 'communication/notices'])
export class AdminCommunicationNoticesCommandController {
  constructor(private readonly service: AdminCommunicationNoticesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Create and broadcast a notice to members' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createNotice(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationNoticeCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createNotice(libraryId, scopedBody);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Update an existing notice' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateNotice(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationNoticeUpdateDto,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.updateNotice(libraryId, id, scopedBody, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/broadcast')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Dispatch notice broadcast across active recipients' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  broadcastNotice(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeBroadcastDomain>> {
    return this.service.broadcastNotice(libraryId, id, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a notice' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteNotice(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteNotice(libraryId, id, tenantContext?.branchId);
  }
}
