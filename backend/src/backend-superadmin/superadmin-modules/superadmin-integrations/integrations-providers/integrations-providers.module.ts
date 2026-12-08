import { Module } from '@nestjs/common';
import { SuperadminIntegrationsProvidersQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-controllers/superadmin-integrations-providers-query.controller.js';
import { SuperadminIntegrationsProvidersCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-controllers/superadmin-integrations-providers-command.controller.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

@Module({
  controllers: [SuperadminIntegrationsProvidersQueryController, SuperadminIntegrationsProvidersCommandController],
  providers: [SuperadminIntegrationsProvidersService],
  exports: [SuperadminIntegrationsProvidersService],
})
export class IntegrationsProvidersModule {}
