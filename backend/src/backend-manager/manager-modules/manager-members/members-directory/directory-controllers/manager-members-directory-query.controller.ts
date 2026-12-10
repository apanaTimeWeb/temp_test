// RESPONSIBILITY: Query & Command controllers for manager members directory (Rule 48).
// FLOW: HTTP request -> ManagerMembersDirectoryQueryController -> ManagerMembersDirectoryService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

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
export class ManagerMembersDirectoryQueryController {
  constructor(private readonly service: ManagerMembersDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members in branch directory with optional filters' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain[]>> {
    return this.service.listMembers(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export filtered members directory as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get member profile detail including seat, shift, locker, and KYC documents' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getMemberById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.getMemberById(libraryId, id);
  }
}
