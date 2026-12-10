// RESPONSIBILITY: NestJS module wiring for superadmin-export.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminExportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ExportManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/export-management.module.js';

@Module({
  imports: [ExportManagementModule],
  exports: [ExportManagementModule],
})
export class SuperadminExportModule {}
