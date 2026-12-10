// RESPONSIBILITY: Query & Command controllers for manager group admissions (Rule 48).
// FLOW: HTTP request -> ManagerMembersGroupAdmissionQueryController -> ManagerMembersGroupAdmissionService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersGroupAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission-rag.mapper.js';
import { MANAGER_GROUP_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  CreateManagerGroupAdmissionDto,
  ManagerGroupAdmissionListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';
import { ManagerMembersGroupAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerGroupAdmissionDomain } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';

@ApiTags('Manager Members - Group Admission')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/group-admission')
export class ManagerMembersGroupAdmissionQueryController {
  constructor(private readonly service: ManagerMembersGroupAdmissionService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List group admission batches' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listGroups(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerGroupAdmissionListQueryDto,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain[]>> {
    return this.service.listGroups(libraryId, query.branchId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get group admission batch detail with enrolled members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getGroupById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    return this.service.getGroupById(libraryId, id);
  }
}
