// RESPONSIBILITY: Query & command controllers for communication notices (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_COMMUNICATION_NOTICES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import { AdminCommunicationNoticeCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';

@ApiTags('Admin Communication - Notices')
@Controller(['api/v1/admin/communication/notices', 'communication/notices'])
export class AdminCommunicationNoticesQueryController {
  constructor(private readonly service: AdminCommunicationNoticesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'List library notices & announcements' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'activeOnly', required: false })
  listNotices(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('priority') priority?: string,
    @Query('activeOnly') activeOnly?: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain[]>> {
    return this.service.listNotices(gymId, branchId, priority, activeOnly);
  }
}

@ApiTags('Admin Communication - Notices')
@Controller(['api/v1/admin/communication/notices', 'communication/notices'])
export class AdminCommunicationNoticesCommandController {
  constructor(private readonly service: AdminCommunicationNoticesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Create and broadcast a notice to members' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createNotice(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminCommunicationNoticeCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    return this.service.createNotice(gymId, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a notice' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteNotice(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteNotice(gymId, id);
  }
}
