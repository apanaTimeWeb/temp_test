import { Module } from '@nestjs/common';
import { SuperadminExportManagementController } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-controllers/superadmin-export-management.controller.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

@Module({
  controllers: [SuperadminExportManagementController],
  providers: [SuperadminExportManagementService],
  exports: [SuperadminExportManagementService],
})
export class ExportManagementModule {}
