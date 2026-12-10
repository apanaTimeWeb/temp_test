// RESPONSIBILITY: NestJS module wiring for export-management: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> ExportManagementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminExportManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-controllers/superadmin-export-management-query.controller.js';
import { SuperadminExportManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-controllers/superadmin-export-management-command.controller.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

@Module({
  controllers: [SuperadminExportManagementQueryController, SuperadminExportManagementCommandController],
  providers: [SuperadminExportManagementService],
  exports: [SuperadminExportManagementService],
})
export class ExportManagementModule {}
