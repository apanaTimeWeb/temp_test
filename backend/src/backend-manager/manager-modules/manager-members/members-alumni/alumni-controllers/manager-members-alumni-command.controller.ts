// RESPONSIBILITY: Command controller for manager alumni records (Rule 48).
// FLOW: HTTP request -> ManagerMembersAlumniCommandController -> ManagerMembersAlumniService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_MEMBERS_ALUMNI_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import { CreateManagerAlumniRecordDto } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';

@ApiTags('Manager Members - Alumni')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniCommandController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Archive an exiting member as alumni and release their seat allocation' })
  createAlumniRecord(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerAlumniRecordDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain>> {
    return this.service.createAlumniRecord(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete an archived alumni record for the active library' })
  deleteAlumniRecord(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteAlumniRecord(libraryId, id);
  }
}
