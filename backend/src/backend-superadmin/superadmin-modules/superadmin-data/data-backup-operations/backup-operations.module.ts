// RESPONSIBILITY: NestJS module wiring for backup-operations: registers its controllers, services, and repositories.
// FLOW: superadmin domain aggregator module -> BackupOperationsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminBackupOperationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-controllers/superadmin-backup-operations-command.controller.js';
import { SuperadminBackupOperationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-controllers/superadmin-backup-operations-query.controller.js';
import { SuperadminBackupOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

@Module({
  controllers: [SuperadminBackupOperationsQueryController, SuperadminBackupOperationsCommandController],
  providers: [SuperadminBackupOperationsStoreRepository, SuperadminBackupOperationsService],
  exports: [SuperadminBackupOperationsService],
})
export class BackupOperationsModule {}
