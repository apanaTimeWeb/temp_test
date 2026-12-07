import { Module } from '@nestjs/common';
import { SuperadminApiAccessKeysController } from './keys-controllers/superadmin-api-access-keys.controller.ts';
import { SuperadminApiAccessKeysService } from './keys-services/superadmin-api-access-keys.service.ts';

@Module({
  controllers: [SuperadminApiAccessKeysController],
  providers: [SuperadminApiAccessKeysService],
  exports: [SuperadminApiAccessKeysService],
})
export class ApiAccessKeysModule {}
