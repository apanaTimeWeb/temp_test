// RESPONSIBILITY: Nest CQRS command routes for branches-overview (Rule 48 & Rule 103).
// FLOW: HTTP request -> SuperadminBranchesOverviewCommandController -> SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewManagerTransferService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Headers, HttpCode, HttpStatus, Param, Patch, Post, Req, UseGuards, UseFilters } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { SuperadminBranchesOverviewManagerTransferService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import { SuperadminBranchesOverviewBranchUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-update.service.js';
import { SuperadminBranchesOverviewBranchStatusService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-status.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - branches-overview')
@Controller('api/v1/superadmin/branches')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewCommandController {
  constructor(
    private readonly createService: SuperadminBranchesOverviewBranchCreateService,
    private readonly closeService: SuperadminBranchesOverviewBranchCloseService,
    private readonly transferService: SuperadminBranchesOverviewManagerTransferService,
    private readonly updateService: SuperadminBranchesOverviewBranchUpdateService,
    private readonly statusService: SuperadminBranchesOverviewBranchStatusService,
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
  @HttpCode(HttpStatus.OK)
  async closeSafely(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.closeService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST branches-overview (transfer-manager)' })
  @Post('transfer-manager')
  @HttpCode(HttpStatus.OK)
  async transferManager(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.transferService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'PATCH branches-overview (:id)' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateBranch(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.updateService.execute(req.user as StandalonePlatformActorContext, id, body);
  }

  @ApiOperation({ summary: 'PATCH branches-overview (:id/status)' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  async updateStatus(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.statusService.execute(req.user as StandalonePlatformActorContext, id, body);
  }
}
