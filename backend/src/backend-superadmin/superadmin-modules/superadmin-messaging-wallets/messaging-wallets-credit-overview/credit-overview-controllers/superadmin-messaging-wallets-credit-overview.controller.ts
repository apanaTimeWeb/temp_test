// RESPONSIBILITY: HTTP boundary of messaging-wallets-credit-overview: serves GET /superadmin/messaging-wallets/credit-overview; verifies the actor via guards and delegates to SuperadminMessagingWalletsCreditOverviewQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - messaging-wallets-credit-overview')
@Controller(['superadmin/messaging-wallets/credit-overview', 'api/v1/superadmin/messaging-wallets/credit-overview'])
export class SuperadminMessagingWalletsCreditOverviewController {
  constructor(private readonly queryService: SuperadminMessagingWalletsCreditOverviewQueryService) {}

  @ApiOperation({ summary: 'GET messaging-wallets-credit-overview (root)' })
  @Get()
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.queryService.getOverview(resolveVerifiedSuperadminActor(req));
  }
}
