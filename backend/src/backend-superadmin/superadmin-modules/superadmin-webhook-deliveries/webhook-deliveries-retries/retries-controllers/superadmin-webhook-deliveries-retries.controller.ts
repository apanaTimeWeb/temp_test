import { Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-services/superadmin-webhook-deliveries-retries.service.js';

@Controller('superadmin/webhook-deliveries/retries')
export class SuperadminWebhookDeliveriesRetriesQueryController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.webhook_deliveries.view',
          'superadmin.webhook_deliveries.retry',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/webhook-deliveries/retries')
export class SuperadminWebhookDeliveriesRetriesCommandController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @Post(':deliveryId')
  retry(
    @Headers() headers: Record<string, string | undefined>,
    @Param('deliveryId') deliveryId: string,
  ) {
    return this.service.retry(this.extractActor(headers), deliveryId);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.webhook_deliveries.view',
          'superadmin.webhook_deliveries.retry',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
