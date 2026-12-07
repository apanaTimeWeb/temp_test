import { Module } from '@nestjs/common';
import { SuperadminBackupOperationsController } from './operations-controllers/superadmin-backup-operations.controller.ts';
import { SuperadminBackupOperationsService } from './operations-services/superadmin-backup-operations.service.ts';

@Module({
  controllers: [SuperadminBackupOperationsController],
  providers: [SuperadminBackupOperationsService],
  exports: [SuperadminBackupOperationsService],
})
export class BackupOperationsModule {}
