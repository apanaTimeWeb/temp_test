// RESPONSIBILITY: Query & command controllers for CRM enquiries (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_ENQUIRIES_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import {
  AdminMembersEnquiryCreateDto,
  AdminMembersEnquiryFollowUpDto,
  AdminMembersEnquiryStatusUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

@ApiTags('Admin Members - Enquiries (CRM)')
@Controller('api/v1/admin/crm')
export class AdminMembersEnquiriesQueryController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'List member enquiries' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listEnquiries(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain[]>> {
    return this.service.listEnquiries(gymId, branchId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Get enquiry details and follow-ups' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getEnquiry(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.getEnquiry(gymId, id);
  }
}

@ApiTags('Admin Members - Enquiries (CRM)')
@Controller('api/v1/admin/crm')
export class AdminMembersEnquiriesCommandController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Create a new enquiry lead' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createEnquiry(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminMembersEnquiryCreateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.createEnquiry(gymId, body);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Update enquiry funnel status' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersEnquiryStatusUpdateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.updateStatus(gymId, id, body);
  }

  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  addFollowUp(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersEnquiryFollowUpDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryFollowUpDomain>> {
    return this.service.addFollowUp(gymId, id, body);
  }
}
