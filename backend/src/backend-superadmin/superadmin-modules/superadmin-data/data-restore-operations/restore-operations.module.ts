// RESPONSIBILITY: NestJS module wiring for restore-operations: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> RestoreOperationsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminRestoreOperationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-controllers/superadmin-restore-operations-query.controller.js';
import { SuperadminRestoreOperationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-controllers/superadmin-restore-operations-command.controller.js';
import { SuperadminRestoreOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

@Module({
  controllers: [SuperadminRestoreOperationsQueryController, SuperadminRestoreOperationsCommandController],
  providers: [SuperadminRestoreOperationsStoreRepository, SuperadminRestoreOperationsService],
  exports: [SuperadminRestoreOperationsStoreRepository, SuperadminRestoreOperationsService],
})
export class RestoreOperationsModule {}
