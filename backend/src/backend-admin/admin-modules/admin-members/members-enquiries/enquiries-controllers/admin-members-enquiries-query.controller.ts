// RESPONSIBILITY: Query controller for CRM enquiries list, detail, staff options, and shift options (Rule 48).
// FLOW: HTTP request -> AdminMembersEnquiriesQueryController -> AdminMembersEnquiriesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_MEMBERS_ENQUIRIES_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import { AdminMembersEnquiriesListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import {
  mapAdminMembersEnquiriesListToRag,
  mapAdminMembersEnquiriesToRag,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries-rag.mapper.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersEnquiryDomain } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryShiftOption,
  AdminEnquiryStaffOption,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

@ApiTags('Admin Members - Enquiries (CRM)')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-enquiries')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/crm')
export class AdminMembersEnquiriesQueryController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'List member enquiries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiries listed' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listEnquiries(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMembersEnquiriesListQueryDto = new AdminMembersEnquiriesListQueryDto(),
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain[]> | unknown> {
    const res = await this.service.listEnquiries(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.status,
      query.page,
      query.limit,
      query.search,
    );
    return query.format === 'rag' ? mapAdminMembersEnquiriesListToRag(res) : res;
  }

  @Get('staff')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'List active staff options for CRM enquiry handling' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff options listed' })
  @ApiQuery({ name: 'branchId', required: false })
  listStaffOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminEnquiryStaffOption[]>> {
    return this.service.listStaffOptions(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'List active shift options for CRM enquiry intake' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Shift options listed' })
  @ApiQuery({ name: 'branchId', required: false })
  listShiftOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminEnquiryShiftOption[]>> {
    return this.service.listShiftOptions(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Get enquiry details and follow-ups' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry retrieved' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enquiry not found' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain> | unknown> {
    const res = await this.service.getEnquiry(libraryId, id, tenantContext?.branchId);
    return format === 'rag' ? { ...res, format: 'rag', data: mapAdminMembersEnquiriesToRag(res.data) } : res;
  }
}
