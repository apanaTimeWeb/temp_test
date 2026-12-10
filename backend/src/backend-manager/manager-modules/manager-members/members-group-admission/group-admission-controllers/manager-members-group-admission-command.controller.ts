// RESPONSIBILITY: Query & Command controllers for manager group admissions (Rule 48).
// FLOW: HTTP request -> ManagerMembersGroupAdmissionCommandController -> ManagerMembersGroupAdmissionService -> response envelope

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
export class ManagerMembersGroupAdmissionCommandController {
  constructor(private readonly service: ManagerMembersGroupAdmissionService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a group admission batch with seat allocation and enrolled members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createGroupAdmission(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerGroupAdmissionDto,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    return this.service.createGroupAdmission(libraryId, dto);
  }
}
