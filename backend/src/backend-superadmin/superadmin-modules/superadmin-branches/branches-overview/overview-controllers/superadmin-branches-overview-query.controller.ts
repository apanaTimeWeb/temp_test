// RESPONSIBILITY: Nest CQRS query routes for branches-overview (Rule 48 & Rule 117).
// FLOW: HTTP GET -> superadmin-branches-overview-query.controller.ts -> BranchDirectoryQueryService.

import { Controller, Get, Query, Req, UseGuards, UseFilters } from '@nestjs/common';
import { CorePlatformJwtGuard } from '../../../../../core/identity/guards/core-platform-jwt.guard.ts';
import { CoreApiExceptionFilter } from '../../../../../core/http/filters/core-api-exception.filter.ts';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '../overview-services/superadmin-branches-overview-branch-directory-query.service.ts';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';

@Controller('api/v1/superadmin/branches')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewQueryController {
  constructor(private readonly queryService: SuperadminBranchesOverviewBranchDirectoryQueryService) {}

  @Get()
  async list(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Query() query: Record<string, unknown>,
  ): Promise<unknown> {
    const ctx = req.user as StandalonePlatformActorContext;
    if (query?.format === 'rag') {
      return { success: true, message: 'OK', data: await this.queryService.listRag(ctx, query), requestId: ctx.requestId, statusCode: 200 };
    }
    return this.queryService.listJson(ctx, query);
  }
}
