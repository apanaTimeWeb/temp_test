import { Module } from '@nestjs/common';
import { SuperadminIntegrationsProvidersQueryController, SuperadminIntegrationsProvidersCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-controllers/superadmin-integrations-providers.controller.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

@Module({
  controllers: [SuperadminIntegrationsProvidersQueryController, SuperadminIntegrationsProvidersCommandController],
  providers: [SuperadminIntegrationsProvidersService],
  exports: [SuperadminIntegrationsProvidersService],
})
export class IntegrationsProvidersModule {}
