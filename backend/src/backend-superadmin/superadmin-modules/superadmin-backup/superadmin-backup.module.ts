// RESPONSIBILITY: Superadmin module artifact for superadmin-backup.module.ts.
import { Module } from '@nestjs/common';
import { BackupOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/backup-operations.module.js';

@Module({
  imports: [BackupOperationsModule],
  exports: [BackupOperationsModule],
})
export class SuperadminBackupModule {}
