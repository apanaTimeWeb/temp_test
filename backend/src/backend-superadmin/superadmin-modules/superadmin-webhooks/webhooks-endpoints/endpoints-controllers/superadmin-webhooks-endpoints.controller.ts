import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-services/superadmin-webhooks-endpoints.service.js';

@Controller('superadmin/webhooks/endpoints')
export class SuperadminWebhooksEndpointsQueryController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.webhooks.endpoints.view',
          'superadmin.webhooks.endpoints.manage',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/webhooks/endpoints')
export class SuperadminWebhooksEndpointsCommandController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @Post()
  register(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.register(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.webhooks.endpoints.view',
          'superadmin.webhooks.endpoints.manage',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
