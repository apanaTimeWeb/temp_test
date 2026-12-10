// RESPONSIBILITY: Query & Command controllers for manager help and support (Rule 48).
// FLOW: HTTP request -> ManagerSettingsHelpSupportCommandController -> ManagerSettingsHelpSupportService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';

@ApiTags('Manager Settings - Help & Support')
@UseGuards(JwtAuthGuard, RolesGuard)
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
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createTicket(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerSupportTicketDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.createTicket(libraryId, dto);
  }
}
