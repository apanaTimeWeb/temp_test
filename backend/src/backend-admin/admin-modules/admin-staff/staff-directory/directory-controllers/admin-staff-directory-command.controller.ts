// RESPONSIBILITY: Command controller for staff directory CRUD, password resets, and session revocation (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffDirectoryCommandController -> AdminStaffDirectoryService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { SkipIdempotencyPayloadStorage } from '@/backend-admin/admin-core/admin-decorators/admin-skip-idempotency-payload-storage.decorator.js';

import { ADMIN_STAFF_DIRECTORY_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import { AdminStaffDirectoryCreateDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import {
  AdminStaffDirectoryResetPasswordDto,
  AdminStaffDirectoryResetPasswordResultDto,
  AdminStaffDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory-extra.dto.js';
import { MAX_ADMIN_STAFF_PHOTO_BYTES, type UploadedStaffPhotoLike } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-photo.helper.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
import type { AdminStaffDirectoryActor } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-types/admin-staff-directory.types.js';

interface AuthenticatedDirectoryRequest {
  readonly ip?: string;
  readonly headers?: Record<string, string | string[] | undefined>;
  readonly socket?: { readonly remoteAddress?: string };
  readonly user?: {
    readonly actorId?: string;
    readonly userId?: string;
    readonly sub?: string;
    readonly id?: string;
    readonly role?: string;
    readonly roles?: string[];
  };
}

function extractActor(req?: AuthenticatedDirectoryRequest): AdminStaffDirectoryActor {
  const fwd = req?.headers?.['x-forwarded-for'];
  const rawIp = typeof fwd === 'string' ? fwd : Array.isArray(fwd) ? fwd[0] : (req?.ip ?? req?.socket?.remoteAddress ?? null);
  return {
    actorId: req?.user?.actorId ?? req?.user?.userId ?? req?.user?.sub ?? req?.user?.id,
    actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
    ipAddress: rawIp,
  };
}

@ApiTags('Admin Staff - Directory')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-directory')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_users', 'api/v1/admin/staff'])
export class AdminStaffDirectoryCommandController {
  constructor(private readonly service: AdminStaffDirectoryService) { }

  @UseInterceptors(IdempotencyInterceptor)
  @SkipIdempotencyPayloadStorage()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Create a staff / branch manager profile' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Staff profile created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid staff payload or branch mismatch' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate username or email' })
  createStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffDirectoryCreateDto,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain & { temporaryPassword?: string; mustChangePassword?: boolean }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createStaff(libraryId, payload, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Update staff profile, salary, bank details, or status' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff profile updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid update payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff profile not found' })
  updateStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminStaffDirectoryUpdateDto,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.updateStaff(libraryId, id, payload, tenantContext?.branchId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke an active staff session' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff session revoked successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active session not found' })
  revokeSession(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.revokeSession(libraryId, sessionId, tenantContext?.branchId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @SkipIdempotencyPayloadStorage()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Issue a one-time temporary or manual password reset for an existing staff member / branch manager' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminStaffDirectoryResetPasswordResultDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff profile not found' })
  resetPassword(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminStaffDirectoryResetPasswordDto,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<{ staffId: string; name: string; username: string; email: string; temporaryPassword: string; mustChangePassword: boolean }>> {
    return this.service.resetPassword(libraryId, id, body, tenantContext?.branchId, extractActor(req));
  }

  @Post(':id/photo')
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_ADMIN_STAFF_PHOTO_BYTES } }), IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Upload private PNG/JPG/WEBP profile photo for a staff member (max 2 MB)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff profile photo uploaded' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid image file or missing Idempotency-Key' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff profile not found' })
  uploadPhoto(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedStaffPhotoLike | undefined,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<{ hasPhoto: boolean; photoUrl: string; mimeType: string; sizeBytes: number }>> {
    return this.service.uploadStaffPhoto(libraryId, id, file, tenantContext?.branchId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Deactivate & soft-delete a staff member' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff profile soft-deleted successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff profile not found' })
  deleteStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req?: AuthenticatedDirectoryRequest,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteStaff(libraryId, id, tenantContext?.branchId, extractActor(req));
  }
}
