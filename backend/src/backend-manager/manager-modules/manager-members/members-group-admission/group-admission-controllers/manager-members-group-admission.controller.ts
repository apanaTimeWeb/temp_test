// RESPONSIBILITY: Query & Command controllers for manager group admissions (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_GROUP_ADMISSION_RATE_TIERS } from '../group-admission-constants/manager-members-group-admission.constants.ts';
import type { ManagerGroupAdmissionDomain } from '../group-admission-domain/manager-members-group-admission.domain.ts';
import {
  CreateManagerGroupAdmissionDto,
  ManagerGroupAdmissionListQueryDto,
} from '../group-admission-dto/manager-members-group-admission.dto.ts';
import { ManagerMembersGroupAdmissionService } from '../group-admission-services/manager-members-group-admission.service.ts';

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
