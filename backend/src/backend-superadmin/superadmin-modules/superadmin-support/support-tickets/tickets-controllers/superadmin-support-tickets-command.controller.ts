// RESPONSIBILITY: HTTP boundary of support-tickets: serves POST /superadmin/support/tickets, PATCH /superadmin/support/tickets/:ticketId/transition; verifies the actor via guards and delegates to SuperadminSupportTicketsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSupportTicketsCommandController -> SuperadminSupportTicketsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - support-tickets')
@Controller(['superadmin/support/tickets', 'api/v1/superadmin/support/tickets'])
export class SuperadminSupportTicketsCommandController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST support-tickets (root)' })
  @Post()
  create(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.create(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH support-tickets (:ticketId/transition)' })
  @Patch(':ticketId/transition')
  transition(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('ticketId') ticketId: string,
    @Body() body: unknown,
  ) {
    return this.service.transition(this.extractActor(req), ticketId, body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
