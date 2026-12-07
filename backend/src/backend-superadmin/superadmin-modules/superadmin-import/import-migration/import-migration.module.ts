import { Module } from '@nestjs/common';
import { SuperadminImportMigrationController } from './migration-controllers/superadmin-import-migration.controller.ts';
import { SuperadminImportMigrationService } from './migration-services/superadmin-import-migration.service.ts';

@Module({
  controllers: [SuperadminImportMigrationController],
  providers: [SuperadminImportMigrationService],
  exports: [SuperadminImportMigrationService],
})
export class ImportMigrationModule {}
