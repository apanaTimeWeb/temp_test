// RESPONSIBILITY: Command controller for manager CRM enquiries (Rule 48).
// FLOW: HTTP request -> ManagerMembersEnquiriesCommandController -> ManagerMembersEnquiriesService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  AddManagerEnquiryFollowUpDto,
  BulkDeleteManagerEnquiriesDto,
  CreateManagerEnquiryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';

@ApiTags('Manager Members - Enquiries')
@ApiBearerAuth()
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
  addFollowUp(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.addFollowUp(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update enquiry status (NEW, FOLLOW_UP, VISITED, CONVERTED, LOST)' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.updateStatus(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete multiple CRM enquiries' })
  bulkDeleteEnquiries(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: BulkDeleteManagerEnquiriesDto,
  ): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    return this.service.bulkDeleteEnquiries(libraryId, dto.ids);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete a CRM enquiry' })
  deleteEnquiry(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    return this.service.bulkDeleteEnquiries(libraryId, [id]);
  }
}
