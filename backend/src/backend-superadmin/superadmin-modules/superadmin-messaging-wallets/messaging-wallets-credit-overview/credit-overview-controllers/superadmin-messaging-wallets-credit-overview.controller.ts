// RESPONSIBILITY: HTTP boundary of messaging-wallets-credit-overview: serves GET /superadmin/messaging-wallets/credit-overview; verifies the actor via guards and delegates to SuperadminMessagingWalletsCreditOverviewQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminMessagingWalletsCreditOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-mappers/superadmin-messaging-wallets-credit-overview-rag.mapper.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - messaging-wallets-credit-overview')
@Controller(['superadmin/messaging-wallets/credit-overview', 'api/v1/superadmin/messaging-wallets/credit-overview'])
export class SuperadminMessagingWalletsCreditOverviewController {
  constructor(private readonly queryService: SuperadminMessagingWalletsCreditOverviewQueryService) {}

  @ApiOperation({ summary: 'GET messaging-wallets-credit-overview (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Messaging wallet credit overview retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async getOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const overview = await this.queryService.getOverview(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return SuperadminMessagingWalletsCreditOverviewRagMapper.toRagDocument(
        overview.channels as unknown as readonly Record<string, unknown>[],
      );
    }
    return overview;
  }
}
