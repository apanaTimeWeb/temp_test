// RESPONSIBILITY: Superadmin module artifact for integrations-providers.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminIntegrationsProvidersQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-controllers/superadmin-integrations-providers-query.controller.js';
import { SuperadminIntegrationsProvidersCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-controllers/superadmin-integrations-providers-command.controller.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-repositories/superadmin-integrations-providers-read.repository.js';

@Module({
  controllers: [SuperadminIntegrationsProvidersQueryController, SuperadminIntegrationsProvidersCommandController],
  providers: [SuperadminIntegrationsProvidersReadRepository, SuperadminIntegrationsProvidersService],
  exports: [SuperadminIntegrationsProvidersService],
})
export class IntegrationsProvidersModule {}
