import { Module } from '@nestjs/common';
import { SuperadminImportMigrationController } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-controllers/superadmin-import-migration.controller.js';
import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-services/superadmin-import-migration.service.js';

@Module({
  controllers: [SuperadminImportMigrationController],
  providers: [SuperadminImportMigrationService],
  exports: [SuperadminImportMigrationService],
})
export class ImportMigrationModule {}
