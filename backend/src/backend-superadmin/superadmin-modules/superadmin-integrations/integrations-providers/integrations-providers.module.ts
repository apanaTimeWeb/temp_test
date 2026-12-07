import { Module } from '@nestjs/common';
import { SuperadminIntegrationsProvidersController } from './providers-controllers/superadmin-integrations-providers.controller.ts';
import { SuperadminIntegrationsProvidersService } from './providers-services/superadmin-integrations-providers.service.ts';

@Module({
  controllers: [SuperadminIntegrationsProvidersController],
  providers: [SuperadminIntegrationsProvidersService],
  exports: [SuperadminIntegrationsProvidersService],
})
export class IntegrationsProvidersModule {}
