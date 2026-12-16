// RESPONSIBILITY: Query controller for manager alumni records (Rule 48).
// FLOW: HTTP request -> ManagerMembersAlumniQueryController -> ManagerMembersAlumniService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';
import { MANAGER_MEMBERS_ALUMNI_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import { ManagerMembersAlumniListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';

@ApiTags('Manager Members - Alumni')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniQueryController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List alumni records with exam/placement status and deposit settlement' })
  async listAlumni(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    const result = await this.service.listAlumni(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerMembersAlumniListToRag(result) as ApiSuccess<ManagerMembersAlumniDomain[]>;
    }
    return result;
  }

  @Get('active-members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active members eligible for graduation archival' })
  listActiveMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
  ) {
    return this.service.listActiveMembers(libraryId, query.branchId);
  }
}
