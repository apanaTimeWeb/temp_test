// RESPONSIBILITY: Query & command controllers for staff directory (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminStaffDirectoryListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_STAFF_DIRECTORY_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
import {
  AdminStaffDirectoryCreateDto,
  AdminStaffDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

@ApiTags('Admin Staff - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller(['api/v1/admin/staff_users', 'api/v1/admin/staff'])
export class AdminStaffDirectoryQueryController {
  constructor(private readonly service: AdminStaffDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List branch staff & managers' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'roleLabel', required: false })
  listStaff(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('roleLabel') roleLabel?: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    return this.service.listStaff(gymId, branchId, status, roleLabel);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get single staff member details' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getStaffById(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    return this.service.getStaffById(gymId, id);
  }
}

@ApiTags('Admin Staff - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller(['api/v1/admin/staff_users', 'api/v1/admin/staff'])
export class AdminStaffDirectoryCommandController {
  constructor(private readonly service: AdminStaffDirectoryService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Create a staff / branch manager profile' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createStaff(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminStaffDirectoryCreateDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    return this.service.createStaff(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Update staff profile, salary, bank details, or status' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStaff(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminStaffDirectoryUpdateDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    return this.service.updateStaff(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Deactivate & soft-delete a staff member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteStaff(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteStaff(gymId, id);
  }
}
