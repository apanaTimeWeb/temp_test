// RESPONSIBILITY: Nest CQRS query routes for branches-overview (Rule 48 & Rule 117).
// FLOW: HTTP request -> SuperadminBranchesOverviewQueryController -> SuperadminBranchesOverviewBranchDirectoryQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseFilters } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - branches-overview')
@Controller('api/v1/superadmin/branches')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewQueryController {
  constructor(private readonly queryService: SuperadminBranchesOverviewBranchDirectoryQueryService) {}

  @ApiOperation({ summary: 'GET branches-overview (root)' })
  @Get()
  async list(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Query() query: Record<string, unknown>,
  ): Promise<unknown> {
    const ctx = req.user as StandalonePlatformActorContext;
    if (query?.format === 'rag') {
      return { success: true, message: 'OK', data: await this.queryService.listRag(ctx, query), requestId: ctx.requestId, statusCode: HttpStatus.OK };
    }
    return this.queryService.listJson(ctx, query);
  }
}
