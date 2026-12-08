// RESPONSIBILITY: Query & command controllers for member complaints (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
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
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('escalated') escalated?: string,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain[]>> {
    return this.service.listComplaints(gymId, branchId, status, priority, escalated);
  }
}

@ApiTags('Admin Communication - Complaints')
@Controller(['api/v1/admin/communication/complaints', 'communication/complaints'])
export class AdminCommunicationComplaintsCommandController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'Submit a new member complaint (supports anonymous)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createComplaint(
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationComplaintUpdateStatusDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
