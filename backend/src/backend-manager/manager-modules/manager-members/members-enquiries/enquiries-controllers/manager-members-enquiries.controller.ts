// RESPONSIBILITY: Query & Command controllers for manager CRM enquiries (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerMembersEnquiriesListToRag } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';

@ApiTags('Manager Members - Enquiries')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/enquiries')
export class ManagerMembersEnquiriesQueryController {
  constructor(private readonly service: ManagerMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List CRM enquiries with follow-up history' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listEnquiries(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerEnquiriesListQueryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    return this.service.listEnquiries(gymId, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single CRM enquiry detail with follow-ups' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getEnquiryById(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.getEnquiryById(gymId, id);
  }
}

@ApiTags('Manager Members - Enquiries')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/members/enquiries')
export class ManagerMembersEnquiriesCommandController {
  constructor(private readonly service: ManagerMembersEnquiriesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a new prospective member enquiry' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createEnquiry(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerEnquiryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.createEnquiry(gymId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  addFollowUp(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.addFollowUp(gymId, id, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update enquiry status (NEW, FOLLOW_UP, VISITED, CONVERTED, LOST)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateStatus(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.updateStatus(gymId, id, dto);
  }
}
