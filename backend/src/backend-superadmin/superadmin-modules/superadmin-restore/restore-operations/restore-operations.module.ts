import { Module } from '@nestjs/common';
import { SuperadminRestoreOperationsController } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-controllers/superadmin-restore-operations.controller.js';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-services/superadmin-restore-operations.service.js';

@Module({
  controllers: [SuperadminRestoreOperationsController],
  providers: [SuperadminRestoreOperationsService],
  exports: [SuperadminRestoreOperationsService],
})
export class RestoreOperationsModule {}
