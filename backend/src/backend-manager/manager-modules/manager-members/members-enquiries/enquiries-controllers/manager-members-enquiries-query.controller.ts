// RESPONSIBILITY: Query controller for manager CRM enquiries (Rule 48).
// FLOW: HTTP request -> ManagerMembersEnquiriesQueryController -> ManagerMembersEnquiriesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersEnquiriesListToRag } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries-rag.mapper.js';
import { MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import { ManagerEnquiriesListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';

@ApiTags('Manager Members - Enquiries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/enquiries')
export class ManagerMembersEnquiriesQueryController {
  constructor(private readonly service: ManagerMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List CRM enquiries with follow-up history' })
  async listEnquiries(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerEnquiriesListQueryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    const result = await this.service.listEnquiries(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerMembersEnquiriesListToRag(result) as ApiSuccess<ManagerEnquiryDomain[]>;
    }
    return result;
  }

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for CRM enquiry creation' })
  getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    return this.service.getBranchContext(libraryId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single CRM enquiry detail with follow-ups' })
  getEnquiryById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.getEnquiryById(libraryId, id);
  }
}
