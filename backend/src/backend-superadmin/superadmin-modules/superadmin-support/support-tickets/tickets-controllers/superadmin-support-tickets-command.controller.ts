// RESPONSIBILITY: HTTP command controller for support-tickets creation and transitions.
// FLOW: HTTP POST/PATCH -> SuperadminSupportTicketsCommandController -> SuperadminSupportTicketsService -> PostgreSQL

import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import {
  SuperadminSupportTicketCreateDto,
  SuperadminSupportTicketGrantLeaseDto,
  SuperadminSupportTicketTransitionDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-commands.dto.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

type TicketsReq = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - support-tickets')
@Controller([SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX}`])
export class SuperadminSupportTicketsCommandController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  private extractActor(req: TicketsReq) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'Create a new SaaS support ticket' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiBody({ type: SuperadminSupportTicketCreateDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Ticket created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate ticket ID conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Post()
  create(@Req() req: TicketsReq, @Body() body: unknown) {
    const actor = this.extractActor(req);
    return this.service.create(body, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    });
  }

  @ApiOperation({ summary: 'Transition ticket status, assignment, escalation, or resolution' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiParam({ name: 'ticketId', type: String })
  @ApiBody({ type: SuperadminSupportTicketTransitionDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket transitioned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid transition payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Patch(':ticketId/transition')
  transition(@Req() req: TicketsReq, @Param('ticketId') ticketId: string, @Body() body: unknown) {
    const actor = this.extractActor(req);
    return this.service.transition(ticketId, body, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    });
  }

  @ApiOperation({ summary: 'Grant an audited time-limited support access lease (dual-control enforced)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiParam({ name: 'ticketId', type: String })
  @ApiBody({ type: SuperadminSupportTicketGrantLeaseDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Support access lease persisted.' })
  @Post(':ticketId/access-lease')
  grantAccessLease(@Req() req: TicketsReq, @Param('ticketId') ticketId: string, @Body() body: unknown) {
    const actor = this.extractActor(req);
    return this.service.grantAccessLease(ticketId, body, { actorId: actor.actorId, roleId: actor.roleId, requestId: actor.requestId, ipAddress: actor.ipAddress });
  }

  @ApiOperation({ summary: 'Revoke active support access leases for a ticket' })
  @ApiParam({ name: 'ticketId', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Support access lease revoked.' })
  @Delete(':ticketId/access-lease')
  revokeAccessLease(@Req() req: TicketsReq, @Param('ticketId') ticketId: string) {
    const actor = this.extractActor(req);
    return this.service.revokeAccessLease(ticketId, { actorId: actor.actorId, roleId: actor.roleId, requestId: actor.requestId, ipAddress: actor.ipAddress });
  }
}
