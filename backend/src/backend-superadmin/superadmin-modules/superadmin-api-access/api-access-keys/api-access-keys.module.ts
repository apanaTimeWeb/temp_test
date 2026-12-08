import { Module } from '@nestjs/common';
import { SuperadminApiAccessKeysQueryController, SuperadminApiAccessKeysCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys.controller.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@Module({
  controllers: [SuperadminApiAccessKeysQueryController, SuperadminApiAccessKeysCommandController],
  providers: [SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
