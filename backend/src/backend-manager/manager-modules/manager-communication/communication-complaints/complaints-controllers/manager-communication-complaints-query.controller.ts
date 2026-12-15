// RESPONSIBILITY: Query & Command controllers for manager member complaints (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationComplaintsQueryController -> ManagerCommunicationComplaintsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';
import { MANAGER_COMPLAINTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import { ManagerComplaintsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';

@ApiTags('Manager Communication - Complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsQueryController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member complaints for branch' })
  async listComplaints(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerComplaintsQueryDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain[]> | unknown> {
    const res = await this.service.listComplaints(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerCommunicationComplaintsListToRag(res.data);
    }
    return res;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch member options for logging complaints' })
  listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerComplaintsQueryDto,
  ) {
    return this.service.listMemberOptions(libraryId, query.branchId);
  }
}
