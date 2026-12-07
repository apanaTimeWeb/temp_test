// RESPONSIBILITY: Query & Command controllers for manager CRM enquiries (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS } from '../enquiries-constants/manager-members-enquiries.constants.ts';
import type { ManagerEnquiryDomain } from '../enquiries-domain/manager-members-enquiries.domain.ts';
import {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '../enquiries-dto/manager-members-enquiries.dto.ts';
import { ManagerMembersEnquiriesService } from '../enquiries-services/manager-members-enquiries.service.ts';

@ApiTags('Manager Members - Enquiries')
@Controller('api/v1/manager/members/enquiries')
export class ManagerMembersEnquiriesQueryController {
  constructor(private readonly service: ManagerMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List CRM enquiries with follow-up history' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  listEnquiries(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerEnquiriesListQueryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    return this.service.listEnquiries(gymId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single CRM enquiry detail with follow-ups' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  getEnquiryById(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.getEnquiryById(gymId, id);
  }
}

@ApiTags('Manager Members - Enquiries')
@Controller('api/v1/manager/members/enquiries')
export class ManagerMembersEnquiriesCommandController {
  constructor(private readonly service: ManagerMembersEnquiriesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a new prospective member enquiry' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  createEnquiry(
    @Headers('x-gym-id') gymId: string | undefined,
    @Body() dto: CreateManagerEnquiryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.createEnquiry(gymId, dto);
  }

  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  addFollowUp(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.addFollowUp(gymId, id, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update enquiry status (NEW, FOLLOW_UP, VISITED, CONVERTED, LOST)' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  updateStatus(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.updateStatus(gymId, id, dto);
  }
}
