// RESPONSIBILITY: Aggregator module for superadmin-data domain (consolidates all data resilience, backup, restore, import, export, and archival sub-modules).
// FLOW: BackendSuperadminModule -> SuperadminDataModule -> child sub-modules

import { Module } from '@nestjs/common';

import { BackupOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/backup-operations/backup-operations.module.js';
import { DataArchivalRetentionPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archival-retention-policy/data-archival-retention-policy.module.js';
import { DataResilienceOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-resilience-overview/data-resilience-overview.module.js';
import { DataResiliencePostureModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-resilience-posture/data-resilience-posture.module.js';
import { ExportManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/export-management/export-management.module.js';
import { ImportMigrationModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/import-migration/import-migration.module.js';
import { RestoreOperationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/restore-operations/restore-operations.module.js';

const SUPERADMIN_DATA_SUBMODULES = [
  DataResilienceOverviewModule,
  DataResiliencePostureModule,
  BackupOperationsModule,
  RestoreOperationsModule,
  ImportMigrationModule,
  ExportManagementModule,
  DataArchivalRetentionPolicyModule,
] as const;

@Module({
  imports: [...SUPERADMIN_DATA_SUBMODULES],
  exports: [...SUPERADMIN_DATA_SUBMODULES],
})
export class SuperadminDataModule {}
