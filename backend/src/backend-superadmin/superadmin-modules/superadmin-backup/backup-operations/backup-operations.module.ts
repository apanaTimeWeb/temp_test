import { Module } from '@nestjs/common';
import { SuperadminBackupOperationsQueryController, SuperadminBackupOperationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-controllers/superadmin-backup-operations.controller.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

@Module({
  controllers: [SuperadminBackupOperationsQueryController, SuperadminBackupOperationsCommandController],
  providers: [SuperadminBackupOperationsService],
  exports: [SuperadminBackupOperationsService],
})
export class BackupOperationsModule {}
