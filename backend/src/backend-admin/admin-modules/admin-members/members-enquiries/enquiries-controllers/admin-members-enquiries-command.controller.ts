// RESPONSIBILITY: Command controller for CRM enquiry creation, status transitions, and follow-ups (Rule 48).
// FLOW: HTTP request -> AdminMembersEnquiriesCommandController -> AdminMembersEnquiriesService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_MEMBERS_ENQUIRIES_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import {
  AdminMembersEnquiryCreateDto,
  AdminMembersEnquiryFollowUpDto,
  AdminMembersEnquiryStatusUpdateDto,
  AdminMembersEnquiryUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';

@ApiTags('Admin Members - Enquiries (CRM)')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-enquiries')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/crm')
export class AdminMembersEnquiriesCommandController {
  constructor(private readonly service: AdminMembersEnquiriesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Enquiry created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or date' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Create a new enquiry lead' })
  createEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminMembersEnquiryCreateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createEnquiry(libraryId, payload, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry updated' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enquiry not found' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Update enquiry lead profile fields' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMembersEnquiryUpdateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.updateEnquiry(libraryId, id, body, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry soft-deleted' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enquiry not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an enquiry lead' })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteEnquiry(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteEnquiry(libraryId, id, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry status updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid status payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enquiry or converted member not found' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Update enquiry funnel status' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMembersEnquiryStatusUpdateDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    return this.service.updateStatus(libraryId, id, body, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Follow-up added' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid follow-up payload or date' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enquiry not found' })
  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_ENQUIRIES_RATE_TIER)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiParam({ name: 'id', format: 'uuid' })
  addFollowUp(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminMembersEnquiryFollowUpDto,
  ): Promise<ApiSuccess<AdminMembersEnquiryFollowUpDomain>> {
    return this.service.addFollowUp(libraryId, id, body, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
