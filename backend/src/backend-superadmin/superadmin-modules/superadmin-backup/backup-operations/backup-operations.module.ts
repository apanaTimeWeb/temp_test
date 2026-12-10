// RESPONSIBILITY: Superadmin module artifact for backup-operations.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminBackupOperationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-controllers/superadmin-backup-operations-query.controller.js';
import { SuperadminBackupOperationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-controllers/superadmin-backup-operations-command.controller.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

@Module({
  controllers: [SuperadminBackupOperationsQueryController, SuperadminBackupOperationsCommandController],
  providers: [SuperadminBackupOperationsService],
  exports: [SuperadminBackupOperationsService],
})
export class BackupOperationsModule {}
