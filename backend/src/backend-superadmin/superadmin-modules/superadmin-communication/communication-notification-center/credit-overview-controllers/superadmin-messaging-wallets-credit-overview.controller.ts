// RESPONSIBILITY: HTTP boundary of messaging-wallets-credit-overview: serves GET /superadmin/messaging-wallets/credit-overview; verifies the actor via guards and delegates to SuperadminMessagingWalletsCreditOverviewQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminMessagingWalletsCreditOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-mappers/superadmin-messaging-wallets-credit-overview-rag.mapper.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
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

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - communication-wallets')
@Controller(['superadmin/communication/wallets', 'api/v1/superadmin/communication/wallets'])
export class SuperadminMessagingTenantWalletsController {
  constructor(private readonly queryService: SuperadminMessagingWalletsCreditOverviewQueryService) {}

  @ApiOperation({ summary: 'GET tenant messaging escrow wallets' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant messaging wallets retrieved from PostgreSQL.' })
  @Get()
  listWallets(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.queryService.listTenantWallets(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST tenant messaging wallet top-up' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Tenant wallet topped up and audited.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library ID or top-up amount.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Library not found.' })
  @Post(':libraryId/top-up')
  topUpWallet(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('libraryId', new ParseUUIDPipe()) libraryId: string,
    @Body() body: unknown,
  ) {
    return this.queryService.topUpTenantWallet(resolveVerifiedSuperadminActor(req), libraryId, body);
  }
}
