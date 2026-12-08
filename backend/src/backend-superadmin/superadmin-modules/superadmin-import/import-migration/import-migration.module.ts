import { Module } from '@nestjs/common';
import { SuperadminImportMigrationQueryController, SuperadminImportMigrationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-controllers/superadmin-import-migration.controller.js';
import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-services/superadmin-import-migration.service.js';

@Module({
  controllers: [SuperadminImportMigrationQueryController, SuperadminImportMigrationCommandController],
  providers: [SuperadminImportMigrationService],
  exports: [SuperadminImportMigrationService],
})
export class ImportMigrationModule {}
