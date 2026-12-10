// RESPONSIBILITY: Query & command controllers for CRM enquiries (Rule 48).
// FLOW: HTTP request -> AdminMembersEnquiriesQueryController -> AdminMembersEnquiriesService -> response envelope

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
export class AdminMembersEnquiriesQueryController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'List member enquiries' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listEnquiries(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain[]> | unknown> {
    const res = await this.service.listEnquiries(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
    return format === 'rag' ? mapAdminMembersEnquiriesListToRag(res.data) : res;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Get enquiry details and follow-ups' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.getEnquiry(libraryId, id, tenantContext?.branchId);
  }
}
