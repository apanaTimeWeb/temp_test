// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Param, Patch, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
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
