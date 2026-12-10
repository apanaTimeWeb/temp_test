// RESPONSIBILITY: Query & Command controllers for manager CRM enquiries (Rule 48).
// FLOW: HTTP request -> ManagerMembersEnquiriesCommandController -> ManagerMembersEnquiriesService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersEnquiriesListToRag } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries-rag.mapper.js';
import { MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';

@ApiTags('Manager Members - Enquiries')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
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
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerEnquiryDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.createEnquiry(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  addFollowUp(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.addFollowUp(libraryId, id, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update enquiry status (NEW, FOLLOW_UP, VISITED, CONVERTED, LOST)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.updateStatus(libraryId, id, dto);
  }
}
