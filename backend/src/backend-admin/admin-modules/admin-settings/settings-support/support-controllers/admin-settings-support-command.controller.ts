// RESPONSIBILITY: Command controller for admin support tickets (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsSupportCommandController -> AdminSettingsSupportService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import {
  AdminSettingsSupportCreateTicketDto,
  AdminSettingsSupportReplyDto,
  AdminSettingsSupportUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-dto/admin-settings-support.dto.js';
import {
  MAX_ADMIN_SUPPORT_ATTACHMENT_BYTES,
  type UploadedAdminSupportFileLike,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-attachment.helper.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

interface AuthenticatedSupportRequest {
  readonly user?: {
    readonly actorId?: string;
    readonly sub?: string;
    readonly role?: string;
    readonly roles?: string[];
  };
}

@ApiTags('Admin Settings - Support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/support')
export class AdminSettingsSupportCommandController {
  constructor(private readonly service: AdminSettingsSupportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Create a support ticket for HQ escalation' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header; must match authenticated JWT libraryId if provided' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Support ticket created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid support ticket payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found for tenant' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket code or idempotency conflict' })
  createTicket(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSettingsSupportCreateTicketDto,
    @Req() req?: AuthenticatedSupportRequest,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createTicket(libraryId, scopedBody, {
      actorId: req?.user?.actorId ?? req?.user?.sub,
      actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reply')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Append an admin reply to an existing support ticket thread' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Reply appended and mirrored to HQ inbox' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid reply payload' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Support ticket not found' })
  replyToTicket(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AdminSettingsSupportReplyDto,
    @Req() req?: AuthenticatedSupportRequest,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.replyToTicket(libraryId, id, body, {
      actorId: req?.user?.actorId ?? req?.user?.sub,
      actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
    }, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Close or reopen an existing admin support ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket status updated and mirrored to HQ inbox' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid status payload' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Support ticket not found' })
  updateTicketStatus(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AdminSettingsSupportUpdateStatusDto,
    @Req() req?: AuthenticatedSupportRequest,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.updateTicketStatus(libraryId, id, body, {
      actorId: req?.user?.actorId ?? req?.user?.sub,
      actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
    }, tenantContext?.branchId);
  }

  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_ADMIN_SUPPORT_ATTACHMENT_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @Post(':id/attachment')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Upload an image or PDF attachment (max 5 MB) to an existing admin support ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Attachment uploaded and mirrored to HQ inbox' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid or oversized file' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Support ticket not found' })
  uploadTicketAttachment(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile() file: UploadedAdminSupportFileLike | undefined,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.uploadTicketAttachment(libraryId, id, file, tenantContext?.branchId);
  }
}
