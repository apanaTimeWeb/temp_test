// RESPONSIBILITY: NestJS module wiring for import-migration: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> ImportMigrationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminImportMigrationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-controllers/superadmin-import-migration-query.controller.js';
import { SuperadminImportMigrationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-controllers/superadmin-import-migration-command.controller.js';
import { SuperadminImportMigrationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-read.repository.js';
import { SuperadminImportMigrationStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';
import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-services/superadmin-import-migration.service.js';

@Module({
  controllers: [SuperadminImportMigrationQueryController, SuperadminImportMigrationCommandController],
  providers: [
    SuperadminImportMigrationReadRepository,
    SuperadminImportMigrationStoreRepository,
    SuperadminImportMigrationService,
  ],
  exports: [SuperadminImportMigrationService],
})
export class ImportMigrationModule {}
