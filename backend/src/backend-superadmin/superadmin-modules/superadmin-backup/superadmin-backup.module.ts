// RESPONSIBILITY: NestJS module wiring for superadmin-backup.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminBackupModule -> controllers/providers

import { Module } from '@nestjs/common';

import { BackupOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/backup-operations.module.js';

@Module({
  imports: [BackupOperationsModule],
  exports: [BackupOperationsModule],
})
export class SuperadminBackupModule {}
