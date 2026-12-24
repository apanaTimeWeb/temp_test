// mocks/fixtures/superadmin_data_overview.fixtures.ts
// Realistic mock fixtures for Superadmin Data Overview

import type {
  SuperadminDataOverviewMetrics,
  SuperadminDataOverviewRpoRtoStatus,
  SuperadminDataOverviewActivityItem,
  SuperadminDataOverviewStorageCategory,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';

export const MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS: SuperadminDataOverviewMetrics = {
  platformDrScore: 90,
  activeSchedulesCount: 2,
  totalSnapshotsCount: 5,
  queuedSnapshotsCount: 0,
  totalStorageUsedGb: 0.023,
  totalStorageUsedMb: 23.26,
  storageQuotaGb: null,
  lastBackupTimestamp: '2026-12-24T08:00:00.000Z',
  lastRestoreDrillTimestamp: '2026-12-24T08:05:00.000Z',
  replicationHealth: 'SINGLE_NODE',
  tenantIsolationIntegrity: 'VERIFIED',
  replicaCount: 0,
  databaseVersion: '18.0',
  backupEngineAvailable: true,
  encryptionActive: false,
};

export const MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO: SuperadminDataOverviewRpoRtoStatus = {
  targetRpoMinutes: 60,
  currentRpoMinutes: 12,
  rpoStatus: 'COMPLIANT',
  targetRtoMinutes: 120,
  testedRtoMinutes: 1,
  rtoStatus: 'COMPLIANT',
  lastDrillPassRate: 100,
  totalDrills: 1,
  completedBackupsCount: 5,
  nextScheduledDrill: '2026-12-31T08:05:00.000Z',
};

export const MOCK_SUPERADMIN_DATA_OVERVIEW_ACTIVITIES: SuperadminDataOverviewActivityItem[] = [
  {
    id: 'act-101',
    timestamp: '2026-12-24T08:00:00.000Z',
    type: 'BACKUP',
    title: 'Local PostgreSQL Snapshot (SHA-256 Verified)',
    details: 'pg_dump custom format archive verified (23.26 MB)',
    tenantName: 'Platform Global',
    status: 'SUCCESS',
    durationSeconds: 4,
    canDownload: true,
    backupId: '11111111-1111-4111-8111-111111111111',
  },
  {
    id: 'act-102',
    timestamp: '2026-12-24T08:05:00.000Z',
    type: 'RESTORE',
    title: 'Archive Verification Drill',
    details: 'SHA-256 matched & pg_restore --list read 172 tables',
    tenantName: 'Platform Global',
    status: 'SUCCESS',
    durationSeconds: 1,
  },
];

export const MOCK_SUPERADMIN_DATA_OVERVIEW_STORAGE: SuperadminDataOverviewStorageCategory[] = [
  { category: 'Core & Tenant Tables', sizeGb: 0.0085, sizeMb: 8.48, percentage: 85, variant: 'primary' },
  { category: 'Audit & Telemetry Logs', sizeGb: 0.0009, sizeMb: 0.93, percentage: 9, variant: 'info' },
  { category: 'Backups & Archives', sizeGb: 0.0003, sizeMb: 0.32, percentage: 3, variant: 'success' },
  { category: 'Import & Export Staging', sizeGb: 0.0003, sizeMb: 0.28, percentage: 3, variant: 'warning' },
];
