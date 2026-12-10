// RESPONSIBILITY: Query & Command controllers for manager new member admission (Rule 48).
// FLOW: HTTP request -> ManagerMembersNewAdmissionCommandController -> ManagerMembersNewAdmissionService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  CreateManagerNewAdmissionDto,
  ManagerNewAdmissionOptionsQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';

@ApiTags('Manager Members - New Admission')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionCommandController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Admit a new member with seat/locker allocation, subscription, and initial payment' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  admitMember(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerNewAdmissionDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    return this.service.admitMember(libraryId, dto);
  }
}
