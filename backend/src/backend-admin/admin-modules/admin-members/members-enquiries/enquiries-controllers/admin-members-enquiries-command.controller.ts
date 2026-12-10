// RESPONSIBILITY: Query & command controllers for CRM enquiries (Rule 48).
// FLOW: HTTP request -> AdminMembersEnquiriesCommandController -> AdminMembersEnquiriesService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminMembersEnquiriesListToRag } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries-rag.mapper.js';
import { ADMIN_MEMBERS_ENQUIRIES_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import {
  AdminMembersEnquiryCreateDto,
  AdminMembersEnquiryFollowUpDto,
  AdminMembersEnquiryStatusUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';

@ApiTags('Admin Members - Enquiries (CRM)')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/crm')
export class AdminMembersEnquiriesCommandController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Create a new enquiry lead' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMembersEnquiryCreateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createEnquiry(libraryId, payload);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Update enquiry funnel status' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersEnquiryStatusUpdateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.updateStatus(libraryId, id, body, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  addFollowUp(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersEnquiryFollowUpDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryFollowUpDomain>> {
    return this.service.addFollowUp(libraryId, id, body, tenantContext?.branchId);
  }
}
