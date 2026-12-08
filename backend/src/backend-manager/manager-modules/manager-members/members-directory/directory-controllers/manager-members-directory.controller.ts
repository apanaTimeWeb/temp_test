// RESPONSIBILITY: Query & Command controllers for manager members directory (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_MEMBERS_DIRECTORY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import {
  ManagerMembersDirectoryListQueryDto,
  UpdateManagerMemberProfileDto,
  UpdateManagerMemberStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';
import { ManagerMembersDirectoryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory.service.js';

@ApiTags('Manager Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/directory')
export class ManagerMembersDirectoryQueryController {
  constructor(private readonly service: ManagerMembersDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members in branch directory with optional filters' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listMembers(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain[]>> {
    return this.service.listMembers(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export filtered members directory as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get member profile detail including seat, shift, locker, and KYC documents' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getMemberById(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.getMemberById(gymId, id);
  }
}

@ApiTags('Manager Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/directory')
export class ManagerMembersDirectoryCommandController {
  constructor(private readonly service: ManagerMembersDirectoryService) {}

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update member status (ACTIVE, EXPIRED, SUSPENDED, BLOCKED, PENDING)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateStatus(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerMemberStatusDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.updateMemberStatus(gymId, id, dto.status);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update member profile details' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateProfile(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerMemberProfileDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.updateMemberProfile(gymId, id, dto);
  }
}
