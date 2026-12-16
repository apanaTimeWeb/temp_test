// RESPONSIBILITY: HTTP command controller for support-tickets creation and transitions.
// FLOW: HTTP POST/PATCH -> SuperadminSupportTicketsCommandController -> SuperadminSupportTicketsService -> PostgreSQL

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, Patch, Post, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - support-tickets')
@Controller(['superadmin/support/tickets', 'api/v1/superadmin/support/tickets'])
export class SuperadminSupportTicketsCommandController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'Create a new SaaS support ticket' })
  @ApiResponse({ status: 201, description: 'Ticket created.' })
  @ApiResponse({ status: 400, description: 'Invalid request payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post()
  create(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: unknown,
  ) {
    const actor = this.extractActor(req);
    return this.service.create(body, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    });
  }

  @ApiOperation({ summary: 'Transition ticket status, assignment, escalation, or resolution' })
  @ApiResponse({ status: 200, description: 'Ticket transitioned.' })
  @ApiResponse({ status: 400, description: 'Invalid transition payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Ticket not found.' })
  @Patch(':ticketId/transition')
  transition(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('ticketId') ticketId: string,
    @Body() body: unknown,
  ) {
    const actor = this.extractActor(req);
    return this.service.transition(ticketId, body, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    });
  }
}
