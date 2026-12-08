import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

@Controller('superadmin/messaging-wallets/credit-overview')
export class SuperadminMessagingWalletsCreditOverviewController {
  constructor(private readonly queryService: SuperadminMessagingWalletsCreditOverviewQueryService) {}

  @Get()
  getOverview(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.messaging_wallets.view'];
    return this.queryService.getOverview({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
