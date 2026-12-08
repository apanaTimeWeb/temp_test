import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@Controller('superadmin/communication/notices')
export class SuperadminCommunicationNoticesQueryController {
  constructor(private readonly service: SuperadminCommunicationNoticesService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.service.list(this.extractActor(headers), format);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.communication.notices.view', 'superadmin.communication.notices.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/communication/notices')
export class SuperadminCommunicationNoticesCommandController {
  constructor(private readonly service: SuperadminCommunicationNoticesService) {}

  @Post()
  publish(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.publish(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.communication.notices.view', 'superadmin.communication.notices.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
