import { Module } from '@nestjs/common';
import { ApiAccessKeysModule } from './api-access-keys/api-access-keys.module.ts';

@Module({
  imports: [ApiAccessKeysModule],
  exports: [ApiAccessKeysModule],
})
export class SuperadminApiAccessModule {}
