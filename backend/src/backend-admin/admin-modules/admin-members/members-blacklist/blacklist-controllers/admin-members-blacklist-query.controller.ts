// RESPONSIBILITY: Query controller for listing blacklisted members with optional RAG projection (Rule 48).
// FLOW: HTTP request -> AdminMembersBlacklistQueryController -> AdminMembersBlacklistService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_MEMBERS_BLACKLIST_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';
import { AdminMembersBlacklistListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-dto/admin-members-blacklist.dto.js';
import { mapAdminMembersBlacklistListToRag } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist-rag.mapper.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';

@ApiTags('Admin Members - Blacklist')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-blacklist')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/blacklist')
export class AdminMembersBlacklistQueryController {
  constructor(private readonly service: AdminMembersBlacklistService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'List blacklisted members for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Blacklist entries listed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listEntries(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMembersBlacklistListQueryDto = new AdminMembersBlacklistListQueryDto(),
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain[]> | unknown> {
    const res = await this.service.listEntries(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query.branchId),
      query.status,
      query.page,
      query.limit,
      query.search,
    );
    return query.format === 'rag' ? mapAdminMembersBlacklistListToRag(res) : res;
  }

  @Get('seat-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'List tenant/branch seat options for blacklist form' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat options listed' })
  async listSeatOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<Array<{ id: string; seatCode: string; branchId: string; status: string }>>> {
    const res = await this.service.listSeatOptions(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
    if (format === 'rag') {
      return { ...res, data: res.data.map(({ id, seatCode, status }) => ({ id, seatCode, branchId: '', status })) };
    }
    return res;
  }
}
