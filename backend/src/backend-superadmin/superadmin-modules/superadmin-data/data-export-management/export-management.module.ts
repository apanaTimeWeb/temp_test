// RESPONSIBILITY: NestJS module wiring for export-management: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> ExportManagementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminExportManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-controllers/superadmin-export-management-query.controller.js';
import { SuperadminExportManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-controllers/superadmin-export-management-command.controller.js';
import { SuperadminExportManagementStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

@Module({
  controllers: [SuperadminExportManagementQueryController, SuperadminExportManagementCommandController],
  providers: [SuperadminExportManagementStoreRepository, SuperadminExportManagementService],
  exports: [SuperadminExportManagementService],
})
export class ExportManagementModule {}
