// RESPONSIBILITY: Thin query controller for manager help & support with verified actor, entitlement guard, and envelope RAG (Rule 48).
// FLOW: HTTP GET -> ManagerSettingsHelpSupportQueryController -> ManagerSettingsHelpSupportService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import type { Response } from 'express';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import { ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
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
export class ManagerSettingsHelpSupportQueryController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

  @Get('tickets')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List support tickets raised by branch manager' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated tickets envelope or PII-free RAG projection' })
  async listTickets(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain[]> | unknown> {
    const result = await this.service.listTickets(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerSettingsHelpSupportListToRag(result) : result;
  }

  @Get('tickets/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single support ticket detail' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Support ticket detail envelope' })
  getTicketById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.getTicketById(libraryId, id, extractActor(req));
  }

  @Get('tickets/:id/attachment')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Download verified attachment for a support ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Binary attachment stream' })
  async downloadTicketAttachment(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadTicketAttachment(libraryId, id, extractActor(req));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const safeName = file.displayName.replaceAll(/["\r\n]/g, '');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName || 'attachment'}"`);
    res.end(file.buffer);
  }

  @Get('announcements')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active platform and admin announcements' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated announcements envelope or PII-free RAG projection' })
  async listAnnouncements(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSupportAnnouncementDomain[]> | unknown> {
    const result = await this.service.listAnnouncements(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerSettingsHelpSupportListToRag(result) : result;
  }

  @Get('system-status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get operational system status for manager portal' })
  @ApiResponse({ status: HttpStatus.OK, description: 'DB-pinged system status envelope' })
  getSystemStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSystemStatusDomain>> {
    return this.service.getSystemStatus(libraryId, extractActor(req));
  }
}
