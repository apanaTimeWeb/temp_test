// RESPONSIBILITY: Superadmin module artifact for api-access-keys.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminApiAccessKeysQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys-query.controller.js';
import { SuperadminApiAccessKeysCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys-command.controller.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';
import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-repositories/superadmin-api-access-keys-read.repository.js';

@Module({
  controllers: [SuperadminApiAccessKeysQueryController, SuperadminApiAccessKeysCommandController],
  providers: [SuperadminApiAccessKeysReadRepository, SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
