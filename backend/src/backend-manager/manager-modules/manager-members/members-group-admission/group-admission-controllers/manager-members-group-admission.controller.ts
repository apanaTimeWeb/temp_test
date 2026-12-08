// RESPONSIBILITY: Query & Command controllers for manager group admissions (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_GROUP_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import type { ManagerGroupAdmissionDomain } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import {
  CreateManagerGroupAdmissionDto,
  ManagerGroupAdmissionListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';
import { ManagerMembersGroupAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission.service.js';

@ApiTags('Manager Members - Group Admission')
@Controller('api/v1/manager/members/group-admission')
export class ManagerMembersGroupAdmissionQueryController {
  constructor(private readonly service: ManagerMembersGroupAdmissionService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List group admission batches' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listGroups(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerGroupAdmissionListQueryDto,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain[]>> {
    return this.service.listGroups(gymId, query.branchId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get group admission batch detail with enrolled members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getGroupById(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    return this.service.getGroupById(gymId, id);
  }
}

@ApiTags('Manager Members - Group Admission')
@Controller('api/v1/manager/members/group-admission')
export class ManagerMembersGroupAdmissionCommandController {
  constructor(private readonly service: ManagerMembersGroupAdmissionService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a group admission batch with seat allocation and enrolled members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createGroupAdmission(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerGroupAdmissionDto,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    return this.service.createGroupAdmission(gymId, dto);
  }
}
