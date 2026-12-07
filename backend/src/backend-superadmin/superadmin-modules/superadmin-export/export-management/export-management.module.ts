import { Module } from '@nestjs/common';
import { SuperadminExportManagementController } from './management-controllers/superadmin-export-management.controller.ts';
import { SuperadminExportManagementService } from './management-services/superadmin-export-management.service.ts';

@Module({
  controllers: [SuperadminExportManagementController],
  providers: [SuperadminExportManagementService],
  exports: [SuperadminExportManagementService],
})
export class ExportManagementModule {}
