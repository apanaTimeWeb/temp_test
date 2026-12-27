// RESPONSIBILITY: Thin command controller for manager help & support with entitlement guard, reply/status endpoints, and idempotency.
// FLOW: HTTP POST/PATCH -> ManagerSettingsHelpSupportCommandController -> ManagerSettingsHelpSupportService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import {
  MAX_SUPPORT_ATTACHMENT_BYTES,
  type UploadedSupportFileLike,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import {
  CreateManagerSupportTicketDto,
  ReplyManagerSupportTicketDto,
  UpdateManagerSupportTicketStatusDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSupportTicketDomain } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerHelpSupportActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Settings - Help & Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:settings-help-support')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/help-support')
export class ManagerSettingsHelpSupportCommandController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('tickets')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a new support ticket' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Created support ticket envelope' })
  createTicket(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerSupportTicketDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.createTicket(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('tickets/:id/reply')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Reply to an existing support ticket thread' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Reply appended and mirrored to HQ inbox' })
  replyToTicket(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReplyManagerSupportTicketDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.replyToTicket(libraryId, id, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('tickets/:id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Close or reopen a support ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Status updated and mirrored to HQ inbox' })
  updateTicketStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerSupportTicketStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.updateTicketStatus(libraryId, id, dto, extractActor(req));
  }

  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_SUPPORT_ATTACHMENT_BYTES } }), IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe upload retries' })
  @ApiConsumes('multipart/form-data')
  @Post('tickets/:id/attachment')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Upload an image or PDF attachment (max 5 MB) to an existing support ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated support ticket with attachment metadata' })
  uploadTicketAttachment(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile() file: UploadedSupportFileLike | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.uploadTicketAttachment(libraryId, id, file, extractActor(req));
  }
}
