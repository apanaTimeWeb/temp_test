// RESPONSIBILITY: Superadmin module artifact for superadmin-api-access.module.ts.
import { Module } from '@nestjs/common';
import { ApiAccessKeysModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/api-access-keys.module.js';

@Module({
  imports: [ApiAccessKeysModule],
  exports: [ApiAccessKeysModule],
})
export class SuperadminApiAccessModule {}
