// RESPONSIBILITY: NestJS module wiring for api-access-keys: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> ApiAccessKeysModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminApiAccessKeysQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-controllers/superadmin-api-access-keys-query.controller.js';
import { SuperadminApiAccessKeysCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-controllers/superadmin-api-access-keys-command.controller.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-services/superadmin-api-access-keys.service.js';
import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.js';

@Module({
  controllers: [SuperadminApiAccessKeysQueryController, SuperadminApiAccessKeysCommandController],
  providers: [SuperadminApiAccessKeysReadRepository, SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
