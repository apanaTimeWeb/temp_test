// RESPONSIBILITY: Query & command controllers for member directory (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminMembersDirectoryListToRag } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_DIRECTORY_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import {
  AdminMembersDirectoryCreateDto,
  AdminMembersDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory.dto.js';
import { AdminMembersDirectoryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory.service.js';

@ApiTags('Admin Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members')
export class AdminMembersDirectoryQueryController {
  constructor(private readonly service: AdminMembersDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List enrolled library members' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  listMembers(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain[]>> {
    return this.service.listMembers(gymId, branchId, status);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get member profile by ID' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getMember(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.getMember(gymId, id);
  }
}

@ApiTags('Admin Members - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members')
export class AdminMembersDirectoryCommandController {
  constructor(private readonly service: AdminMembersDirectoryService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Enroll a new library member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createMember(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminMembersDirectoryCreateDto,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.createMember(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Update member profile or seat/shift/locker' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateMember(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersDirectoryUpdateDto,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.updateMember(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteMember(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteMember(gymId, id);
  }
}
