// RESPONSIBILITY: NestJS module wiring for superadmin-import.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminImportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ImportMigrationModule } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/import-migration.module.js';

@Module({
  imports: [ImportMigrationModule],
  exports: [ImportMigrationModule],
})
export class SuperadminImportModule {}
