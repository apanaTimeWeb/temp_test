import { Module } from '@nestjs/common';
import { BackupOperationsModule } from './backup-operations/backup-operations.module.ts';

@Module({
  imports: [BackupOperationsModule],
  exports: [BackupOperationsModule],
})
export class SuperadminBackupModule {}
