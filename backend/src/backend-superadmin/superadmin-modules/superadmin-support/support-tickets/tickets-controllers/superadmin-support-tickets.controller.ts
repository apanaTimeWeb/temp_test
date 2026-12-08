import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@Controller('superadmin/support/tickets')
export class SuperadminSupportTicketsQueryController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: string,
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.service.list(this.extractActor(headers), status, format);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.support.tickets.view',
          'superadmin.support.tickets.create',
          'superadmin.support.tickets.update',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/support/tickets')
export class SuperadminSupportTicketsCommandController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  @Post()
  create(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.create(this.extractActor(headers), body);
  }

  @Patch(':ticketId/transition')
  transition(
    @Headers() headers: Record<string, string | undefined>,
    @Param('ticketId') ticketId: string,
    @Body() body: unknown,
  ) {
    return this.service.transition(this.extractActor(headers), ticketId, body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.support.tickets.view',
          'superadmin.support.tickets.create',
          'superadmin.support.tickets.update',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
