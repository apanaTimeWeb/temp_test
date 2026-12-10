// RESPONSIBILITY: NestJS module wiring for superadmin-api-access.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminApiAccessModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ApiAccessKeysModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/api-access-keys.module.js';

@Module({
  imports: [ApiAccessKeysModule],
  exports: [ApiAccessKeysModule],
})
export class SuperadminApiAccessModule {}
