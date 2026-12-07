import { Module } from '@nestjs/common';
import { ImportMigrationModule } from './import-migration/import-migration.module.ts';

@Module({
  imports: [ImportMigrationModule],
  exports: [ImportMigrationModule],
})
export class SuperadminImportModule {}
