// RESPONSIBILITY: Query & Command controllers for manager members directory (Rule 48).
// FLOW: HTTP request -> ManagerMembersDirectoryCommandController -> ManagerMembersDirectoryService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';
import { MANAGER_MEMBERS_DIRECTORY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryListQueryDto,
  UpdateManagerMemberProfileDto,
  UpdateManagerMemberStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';
import { ManagerMembersDirectoryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';

@ApiTags('Manager Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/directory')
export class ManagerMembersDirectoryCommandController {
  constructor(private readonly service: ManagerMembersDirectoryService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update member status (ACTIVE, EXPIRED, SUSPENDED, BLOCKED, PENDING)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerMemberStatusDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.updateMemberStatus(libraryId, id, dto.status);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update member profile details' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateProfile(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerMemberProfileDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.updateMemberProfile(libraryId, id, dto);
  }
}
