// RESPONSIBILITY: Query & Command controllers for manager alumni records (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_MEMBERS_ALUMNI_RATE_TIERS } from '../alumni-constants/manager-members-alumni.constants.ts';
import type { ManagerMembersAlumniDomain } from '../alumni-domain/manager-members-alumni.domain.ts';
import {
  CreateManagerAlumniRecordDto,
  ManagerMembersAlumniListQueryDto,
} from '../alumni-dto/manager-members-alumni.dto.ts';
import { ManagerMembersAlumniService } from '../alumni-services/manager-members-alumni.service.ts';

@ApiTags('Manager Members - Alumni')
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniQueryController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List alumni records with exam/placement status and deposit settlement' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAlumni(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    return this.service.listAlumni(gymId, query.branchId);
  }
}

@ApiTags('Manager Members - Alumni')
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniCommandController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Archive an exiting member as alumni and release their seat allocation' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createAlumniRecord(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerAlumniRecordDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain>> {
    return this.service.createAlumniRecord(gymId, dto);
  }
}
