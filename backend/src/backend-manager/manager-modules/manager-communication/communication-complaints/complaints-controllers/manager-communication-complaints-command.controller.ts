// RESPONSIBILITY: Query & Command controllers for manager member complaints (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationComplaintsCommandController -> ManagerCommunicationComplaintsService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';
import { MANAGER_COMPLAINTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import {
  CreateManagerComplaintDto,
  ManagerComplaintsQueryDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';

@ApiTags('Manager Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsCommandController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Log a new member complaint' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createComplaint(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.createComplaint(libraryId, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update or resolve a member complaint' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  resolveComplaint(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: ResolveManagerComplaintDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    return this.service.resolveComplaint(libraryId, id, dto);
  }
}
