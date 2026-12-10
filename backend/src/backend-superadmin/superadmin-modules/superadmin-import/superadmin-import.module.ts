// RESPONSIBILITY: Superadmin module artifact for superadmin-import.module.ts.
import { Module } from '@nestjs/common';
import { ImportMigrationModule } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/import-migration.module.js';

@Module({
  imports: [ImportMigrationModule],
  exports: [ImportMigrationModule],
})
export class SuperadminImportModule {}
