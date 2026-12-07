import { Module } from '@nestjs/common';
import { SuperadminRestoreOperationsController } from './operations-controllers/superadmin-restore-operations.controller.ts';
import { SuperadminRestoreOperationsService } from './operations-services/superadmin-restore-operations.service.ts';

@Module({
  controllers: [SuperadminRestoreOperationsController],
  providers: [SuperadminRestoreOperationsService],
  exports: [SuperadminRestoreOperationsService],
})
export class RestoreOperationsModule {}
