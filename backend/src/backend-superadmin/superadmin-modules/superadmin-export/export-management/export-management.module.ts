import { Module } from '@nestjs/common';
import { SuperadminExportManagementQueryController, SuperadminExportManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-controllers/superadmin-export-management.controller.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

@Module({
  controllers: [SuperadminExportManagementQueryController, SuperadminExportManagementCommandController],
  providers: [SuperadminExportManagementService],
  exports: [SuperadminExportManagementService],
})
export class ExportManagementModule {}
