// RESPONSIBILITY: Query & command controllers for member complaints (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';
import {
  AdminCommunicationComplaintCreateDto,
  AdminCommunicationComplaintUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';

@ApiTags('Admin Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller(['api/v1/admin/communication/complaints', 'communication/complaints'])
export class AdminCommunicationComplaintsQueryController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'List member complaints & escalations' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'escalated', required: false })
  listComplaints(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('escalated') escalated?: string,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain[]>> {
    return this.service.listComplaints(gymId, branchId, status, priority, escalated);
  }
}

@ApiTags('Admin Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller(['api/v1/admin/communication/complaints', 'communication/complaints'])
export class AdminCommunicationComplaintsCommandController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Submit a new member complaint (supports anonymous)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createComplaint(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminCommunicationComplaintCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    return this.service.createComplaint(gymId, body);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Update complaint resolution status or escalate to HQ' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationComplaintUpdateStatusDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
