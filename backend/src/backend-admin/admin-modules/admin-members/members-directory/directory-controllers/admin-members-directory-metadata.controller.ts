// RESPONSIBILITY: Controller for member metadata options and renewal reminders; MUST be registered before QueryController so literal routes precede :id (AD-U17-B14).
// FLOW: HTTP request -> AdminMembersDirectoryMetadataController -> AdminMembersDirectoryMetadataService -> response envelope

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { AdminCoreIdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_MEMBERS_DIRECTORY_RATE_TIER, MEMBER_METADATA_KINDS } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import {
  AdminMemberMetadataKindQueryDto,
  AdminMemberMetadataOptionCreateDto,
  AdminMemberRenewalReminderCreateDto,
  AdminMemberRenewalRemindersQueryDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-metadata.dto.js';
import { AdminMembersDirectoryMetadataService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-metadata.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMemberMetadataOptionItem,
  AdminMemberRenewalReminderItem,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.js';

@ApiTags('Admin Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-directory')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members')
export class AdminMembersDirectoryMetadataController {
  constructor(private readonly service: AdminMembersDirectoryMetadataService) {}

  @Get('metadata-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List member category and department metadata options' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'kind', required: false, enum: MEMBER_METADATA_KINDS })
  @ApiResponse({ status: HttpStatus.OK, description: 'Metadata options listed' })
  listMetadataOptions(
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMemberMetadataKindQueryDto = new AdminMemberMetadataKindQueryDto(),
  ): Promise<ApiSuccess<AdminMemberMetadataOptionItem[]>> {
    return this.service.listMetadataOptions(libraryId, query.kind);
  }

  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @Post('metadata-options')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Create a member category or department metadata option' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Metadata option created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate metadata option' })
  createMetadataOption(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMemberMetadataOptionCreateDto,
  ): Promise<ApiSuccess<AdminMemberMetadataOptionItem>> {
    return this.service.createMetadataOption(libraryId, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @Delete('metadata-options/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a member metadata option' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Metadata option soft-deleted' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Metadata option not found' })
  deleteMetadataOption(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: boolean; id: string }>> {
    return this.service.deleteMetadataOption(libraryId, id, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @Get('renewal-reminders')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List member renewal reminders (newest first, capped at 500)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Renewal reminders listed' })
  listRenewalReminders(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMemberRenewalRemindersQueryDto = new AdminMemberRenewalRemindersQueryDto(),
  ): Promise<ApiSuccess<AdminMemberRenewalReminderItem[]>> {
    return this.service.listRenewalReminders(libraryId, resolveAuthorizedBranchId(tenantContext, query.branchId));
  }

  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @Post(':id/renewal-reminders')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Record a renewal reminder sent to a member' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Renewal reminder recorded' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found' })
  recordRenewalReminder(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMemberRenewalReminderCreateDto = new AdminMemberRenewalReminderCreateDto(),
  ): Promise<ApiSuccess<AdminMemberRenewalReminderItem>> {
    return this.service.recordRenewalReminder(libraryId, id, body, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }
}
