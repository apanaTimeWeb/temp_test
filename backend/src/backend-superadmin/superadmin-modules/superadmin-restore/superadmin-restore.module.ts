// RESPONSIBILITY: NestJS module wiring for superadmin-restore.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminRestoreModule -> controllers/providers

import { Module } from '@nestjs/common';

import { RestoreOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/restore-operations.module.js';

@Module({
  imports: [RestoreOperationsModule],
  exports: [RestoreOperationsModule],
})
export class SuperadminRestoreModule {}
