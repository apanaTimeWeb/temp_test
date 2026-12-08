import { ApiOperation, ApiTags } from '@nestjs/swagger';
// RESPONSIBILITY: Nest CQRS command routes for branches-overview (Rule 48 & Rule 103).
// FLOW: HTTP POST/PATCH -> superadmin-branches-overview-command.controller.ts -> Create/Close/Transfer Services.

import { Body, Controller, Headers, Post, Req, UseGuards, UseFilters } from '@nestjs/common';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { SuperadminBranchesOverviewManagerTransferService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@ApiTags('Superadmin - branches-overview')
@Controller('api/v1/superadmin/branches')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewCommandController {
  constructor(
    private readonly createService: SuperadminBranchesOverviewBranchCreateService,
    private readonly closeService: SuperadminBranchesOverviewBranchCloseService,
    private readonly transferService: SuperadminBranchesOverviewManagerTransferService,
  ) {}

  @ApiOperation({ summary: 'POST branches-overview (root)' })
  @Post()
  async create(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.createService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST branches-overview (close)' })
  @Post('close')
  async closeSafely(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.closeService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST branches-overview (transfer-manager)' })
  @Post('transfer-manager')
  async transferManager(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.transferService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }
}
