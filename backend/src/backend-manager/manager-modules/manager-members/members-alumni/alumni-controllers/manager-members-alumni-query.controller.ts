// RESPONSIBILITY: Query & Command controllers for manager alumni records (Rule 48).
// FLOW: HTTP request -> ManagerMembersAlumniQueryController -> ManagerMembersAlumniService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';
import { MANAGER_MEMBERS_ALUMNI_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  CreateManagerAlumniRecordDto,
  ManagerMembersAlumniListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';

@ApiTags('Manager Members - Alumni')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniQueryController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List alumni records with exam/placement status and deposit settlement' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAlumni(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    return this.service.listAlumni(libraryId, query.branchId);
  }
}
