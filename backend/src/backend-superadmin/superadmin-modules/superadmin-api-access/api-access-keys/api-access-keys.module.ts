import { Module } from '@nestjs/common';
import { SuperadminApiAccessKeysController } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-controllers/superadmin-api-access-keys.controller.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@Module({
  controllers: [SuperadminApiAccessKeysController],
  providers: [SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
