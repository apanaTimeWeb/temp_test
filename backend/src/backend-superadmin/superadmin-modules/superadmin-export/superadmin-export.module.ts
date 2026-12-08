import { Module } from '@nestjs/common';
import { ExportManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/export-management.module.js';

@Module({
  imports: [ExportManagementModule],
  exports: [ExportManagementModule],
})
export class SuperadminExportModule {}
