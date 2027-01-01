// RESPONSIBILITY: Thin query controller for members directory with verified actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersDirectoryQueryController -> ManagerMembersDirectoryService -> ApiSuccess envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { MANAGER_MEMBERS_DIRECTORY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import { ManagerMembersDirectoryListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';
import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';
import { ManagerMembersDirectoryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type {
  ManagerDirectoryActorContext,
  ManagerDirectoryEditOptions,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerDirectoryActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Directory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-directory')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/directory')
export class ManagerMembersDirectoryQueryController {
  constructor(private readonly service: ManagerMembersDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members in branch directory with optional filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated members directory envelope (or RAG projection)' })
  async listMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain[]> | unknown> {
    const result = await this.service.listMembers(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') return mapManagerMembersDirectoryListToRag(result);
    return result;
  }

  @Get('edit-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active plans, shifts, seats, and lockers for member profile editing' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch edit options envelope' })
  getEditOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDirectoryEditOptions>> {
    return this.service.getEditOptions(libraryId, query.branchId, extractVerifiedActor(req), query.includeMemberId);
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export filtered members directory as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersDirectoryListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number; truncated: boolean }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }

  @Get(':id/photo')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Download private member avatar photo' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async downloadMemberPhoto(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadMemberPhoto(libraryId, id, extractVerifiedActor(req));
    const safeName = file.fileName.replaceAll(/[\r\n"\\]/g, '_').trim().slice(0, 120) || 'photo';
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.send(file.buffer);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_DIRECTORY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get member profile detail including seat, shift, locker, and KYC documents' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member detail envelope' })
  getMemberById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    return this.service.getMemberById(libraryId, id, extractVerifiedActor(req));
  }
}
