// RESPONSIBILITY: Command controller for admin shifts management (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SHIFTS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';
import {
  AdminShiftsCreateRequestDto,
  AdminShiftsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';

@ApiTags('Admin Shifts - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/shifts')
export class AdminShiftsManagementCommandController {
  constructor(private readonly service: AdminShiftsManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Create a branch operating shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createShift(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminShiftsCreateRequestDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    return this.service.createShift(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Update a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateShift(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminShiftsUpdateRequestDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    return this.service.updateShift(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteShift(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteShift(gymId, id);
  }
}
