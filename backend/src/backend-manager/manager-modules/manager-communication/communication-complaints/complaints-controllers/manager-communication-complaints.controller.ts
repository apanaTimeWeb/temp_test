// RESPONSIBILITY: Query & Command controllers for manager member complaints (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_COMPLAINTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import {
  CreateManagerComplaintDto,
  ManagerComplaintsQueryDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

@ApiTags('Manager Communication - Complaints')
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsQueryController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member complaints for branch' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listComplaints(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerComplaintsQueryDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain[]>> {
    return this.service.listComplaints(gymId, query);
  }
}

@ApiTags('Manager Communication - Complaints')
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsCommandController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Log a new member complaint' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createComplaint(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.createComplaint(gymId, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update or resolve a member complaint' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  resolveComplaint(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: ResolveManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.resolveComplaint(gymId, id, dto);
  }
}
