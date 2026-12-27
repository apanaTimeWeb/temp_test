// RESPONSIBILITY: Thin command controller for CRM enquiries with verified actor, idempotency, and Swagger.
// FLOW: HTTP POST|PATCH|DELETE -> ManagerMembersEnquiriesCommandController -> ManagerMembersEnquiriesService

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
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
import type { ManagerEnquiryActorContext } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerEnquiryActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Enquiries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-enquiries')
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
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Enquiry created envelope' })
  createEnquiry(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerEnquiryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.createEnquiry(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/follow-ups')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Add a follow-up entry to an enquiry' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Follow-up added envelope' })
  addFollowUp(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AddManagerEnquiryFollowUpDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.addFollowUp(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update enquiry status (NEW, FOLLOW_UP, VISITED, CONVERTED, LOST)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry status updated envelope' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerEnquiryStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    return this.service.updateStatus(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete multiple CRM enquiries' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Bulk delete summary envelope' })
  bulkDeleteEnquiries(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: BulkDeleteManagerEnquiriesDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    return this.service.bulkDeleteEnquiries(libraryId, dto.ids, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft-delete a CRM enquiry' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Delete summary envelope' })
  deleteEnquiry(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    return this.service.deleteEnquiry(libraryId, id, extractVerifiedActor(req));
  }
}
