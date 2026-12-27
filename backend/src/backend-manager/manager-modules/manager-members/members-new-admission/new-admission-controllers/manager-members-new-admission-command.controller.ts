// RESPONSIBILITY: Thin command controller for new member admission with verified actor, idempotency, and Swagger.
// FLOW: HTTP POST -> ManagerMembersNewAdmissionCommandController -> ManagerMembersNewAdmissionService

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, SetMetadata, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  MAX_MEMBER_DOC_BYTES,
  MAX_MEMBER_PHOTO_BYTES,
  type UploadedAdmissionFileLike,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-upload.helper.js';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_NEW_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  CreateManagerNewAdmissionDto,
  UploadMemberDocumentMetaDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNewAdmissionMemberDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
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

@ApiTags('Manager Members - New Admission')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-new-admission')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/new-admission')
export class ManagerMembersNewAdmissionCommandController {
  constructor(private readonly service: ManagerMembersNewAdmissionService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Admit a new member with seat/locker allocation, subscription, deposit, promise, and payment' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Member admitted envelope' })
  admitMember(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerNewAdmissionDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    return this.service.admitMember(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_MEMBER_PHOTO_BYTES } }), IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe upload retries' })
  @ApiConsumes('multipart/form-data')
  @Post(':memberId/photo')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Upload member avatar photo (PNG/JPG/WEBP, max 2 MB)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Photo metadata envelope' })
  uploadMemberPhoto(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @UploadedFile() file: UploadedAdmissionFileLike | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ memberId: string; storageKey: string; mimeType: string; sizeBytes: number }>> {
    return this.service.uploadMemberPhoto(libraryId, memberId, file, extractVerifiedActor(req));
  }

  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_MEMBER_DOC_BYTES } }), IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe upload retries' })
  @ApiConsumes('multipart/form-data')
  @Post(':memberId/documents')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NEW_ADMISSION_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Upload member KYC document binary (PDF/PNG/JPG/WEBP, max 5 MB)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Document metadata envelope' })
  uploadMemberDocument(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @UploadedFile() file: UploadedAdmissionFileLike | undefined,
    @Body() body: UploadMemberDocumentMetaDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ memberId: string; document: Record<string, string | number> }>> {
    return this.service.uploadMemberDocument(libraryId, memberId, file, body ?? {}, extractVerifiedActor(req));
  }
}
