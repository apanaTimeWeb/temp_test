// RESPONSIBILITY: Nest CQRS command routes for branches-overview (Rule 48 & Rule 103).
// FLOW: HTTP POST/PATCH -> superadmin-branches-overview-command.controller.ts -> Create/Close/Transfer Services.

import { Body, Controller, Headers, Post, Req, UseGuards, UseFilters } from '@nestjs/common';
import { CorePlatformJwtGuard } from '../../../../../core/identity/guards/core-platform-jwt.guard.ts';
import { CoreApiExceptionFilter } from '../../../../../core/http/filters/core-api-exception.filter.ts';
import { SuperadminBranchesOverviewBranchCreateService } from '../overview-services/superadmin-branches-overview-branch-create.service.ts';
import { SuperadminBranchesOverviewBranchCloseService } from '../overview-services/superadmin-branches-overview-branch-close.service.ts';
import { SuperadminBranchesOverviewManagerTransferService } from '../overview-services/superadmin-branches-overview-manager-transfer.service.ts';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import type { SuperadminBranchesOverviewCommandResponseDto } from '../overview-dto/superadmin-branches-overview-command-response.dto.ts';

@Controller('api/v1/superadmin/branches')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewCommandController {
  constructor(
    private readonly createService: SuperadminBranchesOverviewBranchCreateService,
    private readonly closeService: SuperadminBranchesOverviewBranchCloseService,
    private readonly transferService: SuperadminBranchesOverviewManagerTransferService,
  ) {}

  @Post()
  async create(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.createService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @Post('close')
  async closeSafely(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.closeService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @Post('transfer-manager')
  async transferManager(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.transferService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }
}
