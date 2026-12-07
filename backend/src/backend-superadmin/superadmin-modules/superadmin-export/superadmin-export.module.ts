import { Module } from '@nestjs/common';
import { ExportManagementModule } from './export-management/export-management.module.ts';

@Module({
  imports: [ExportManagementModule],
  exports: [ExportManagementModule],
})
export class SuperadminExportModule {}
