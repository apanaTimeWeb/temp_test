// RESPONSIBILITY: Thin query controller for new admission with verified actor, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersNewAdmissionQueryController -> ManagerMembersNewAdmissionService

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionOptionsQueryDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionEnquiryPrefillDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerAdmissionActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

function sanitizeHeaderFileName(raw: string): string {
  const cleaned = raw.replaceAll(/[\r\n"\\]/g, '_').trim();
  return cleaned.slice(0, 120) || 'file';
}

@ApiTags('Manager Members - New Admission')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-new-admission')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionQueryController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for new member admission' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Scoped branch context envelope' })
  getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ branchId: string | null; branchName: string | null }>> {
    return this.service.getBranchContext(libraryId, extractVerifiedActor(req));
  }

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get admission dropdown options (plans, shifts, free seats, free lockers, pricing rules)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Admission options envelope (or PII-free RAG projection)' })
  async getOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNewAdmissionOptionsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain> | unknown> {
    const result = await this.service.getOptions(libraryId, query.branchId, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerMembersNewAdmissionListToRag(result);
    }
    return result;
  }

  @Get('enquiries/:enquiryId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Fetch branch-scoped enquiry prefill details for admission conversion (no client storage PII)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enquiry prefill envelope' })
  getEnquiryPrefill(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('enquiryId', new ParseUUIDPipe()) enquiryId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNewAdmissionEnquiryPrefillDomain>> {
    return this.service.getEnquiryPrefill(libraryId, enquiryId, extractVerifiedActor(req));
  }

  @Get('coupons/validate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Validate an active discount coupon for new member admission in the selected branch' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon validation envelope' })
  validateCoupon(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNewAdmissionValidateCouponQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNewAdmissionCouponValidationDomain>> {
    return this.service.validateCoupon(libraryId, query, extractVerifiedActor(req));
  }

  @Get(':memberId/photo')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Download private member avatar photo' })
  async downloadMemberPhoto(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadMemberPhoto(libraryId, memberId, extractVerifiedActor(req));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `inline; filename="${sanitizeHeaderFileName(file.fileName)}"`);
    res.send(file.buffer);
  }

  @Get(':memberId/documents/:docId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Download private member KYC document' })
  async downloadMemberDocument(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Param('docId') docId: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadMemberDocument(libraryId, memberId, docId, extractVerifiedActor(req));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizeHeaderFileName(file.fileName)}"`);
    res.send(file.buffer);
  }
}
