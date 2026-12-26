// RESPONSIBILITY: Query controller for admin support tickets and announcements (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsSupportQueryController -> AdminSettingsSupportService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import type { Response } from 'express';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsSupportListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-rag.mapper.js';
import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import {
  AdminSettingsSupportDetailQueryDto,
  AdminSettingsSupportListQueryDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-dto/admin-settings-support.dto.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSupportAnnouncementDomain,
  AdminSettingsSupportTicketDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

@ApiTags('Admin Settings - Support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/support')
export class AdminSettingsSupportQueryController {
  constructor(private readonly service: AdminSettingsSupportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'List support tickets for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Support tickets listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or pagination parameters' })
  async listTickets(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminSettingsSupportListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listTickets(libraryId, authorizedBranchId, query);
    if (query?.format === 'rag') {
      return mapAdminSettingsSupportListToRag(res);
    }
    return res;
  }

  @Get('announcements')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'List active platform operational announcements' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform announcements listed successfully' })
  listAnnouncements(
    @AdminTenantId() libraryId?: string,
  ): Promise<ApiSuccess<AdminSettingsSupportAnnouncementDomain[]>> {
    return this.service.listAnnouncements(libraryId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Get support ticket detail by ID' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Support ticket retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Support ticket not found' })
  async getTicket(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query?: AdminSettingsSupportDetailQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain> | unknown> {
    const res = await this.service.getTicket(libraryId, id, tenantContext?.branchId);
    if (query?.format === 'rag') {
      return mapAdminSettingsSupportListToRag(res);
    }
    return res;
  }

  @Get(':id/attachment')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Download verified attachment for an admin support ticket' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Binary attachment stream' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or attachment not found' })
  async downloadTicketAttachment(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadTicketAttachment(libraryId, id, tenantContext?.branchId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${file.displayName.replaceAll('"', '')}"`);
    res.end(file.buffer);
  }
}
