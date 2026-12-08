// RESPONSIBILITY: Query & Command controllers for manager new member admission (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import type {
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import {
  CreateManagerNewAdmissionDto,
  ManagerNewAdmissionOptionsQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

@ApiTags('Manager Members - New Admission')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionQueryController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get admission dropdown options (plans, shifts, available seats, available lockers)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getOptions(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerNewAdmissionOptionsQueryDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain>> {
    return this.service.getOptions(gymId, query.branchId);
  }
}

@ApiTags('Manager Members - New Admission')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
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
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerNewAdmissionDto,
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    return this.service.admitMember(gymId, dto);
  }
}
