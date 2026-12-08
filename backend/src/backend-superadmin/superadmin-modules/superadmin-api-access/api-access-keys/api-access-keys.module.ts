import { Module } from '@nestjs/common';
import { SuperadminApiAccessKeysQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys-query.controller.js';
import { SuperadminApiAccessKeysCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys-command.controller.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@Module({
  controllers: [SuperadminApiAccessKeysQueryController, SuperadminApiAccessKeysCommandController],
  providers: [SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
