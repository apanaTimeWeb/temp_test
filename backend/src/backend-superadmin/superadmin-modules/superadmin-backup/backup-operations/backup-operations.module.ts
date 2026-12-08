import { Module } from '@nestjs/common';
import { SuperadminBackupOperationsController } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-controllers/superadmin-backup-operations.controller.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

@Module({
  controllers: [SuperadminBackupOperationsController],
  providers: [SuperadminBackupOperationsService],
  exports: [SuperadminBackupOperationsService],
})
export class BackupOperationsModule {}
