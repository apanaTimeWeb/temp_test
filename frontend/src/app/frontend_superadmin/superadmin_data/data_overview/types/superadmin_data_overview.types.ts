// types/superadmin_data_overview.types.ts
// Canonical TypeScript interfaces for Superadmin Data Overview

export interface SuperadminDataOverviewMetrics {
  platformDrScore: number; // 0 to 100
  activeSchedulesCount: number;
  totalSnapshotsCount: number;
  queuedSnapshotsCount?: number;
  totalStorageUsedGb: number;
  totalStorageUsedMb?: number;
  storageQuotaGb: number | null;
  lastBackupTimestamp: string | null;
  lastRestoreDrillTimestamp: string | null;
  replicationHealth: 'OPTIMAL' | 'SINGLE_NODE' | 'DEGRADED' | 'FAILED';
  tenantIsolationIntegrity: 'VERIFIED' | 'NOT_VERIFIED' | 'ATTENTION_REQUIRED' | 'VERIFIED_100_PERCENT';
  replicaCount?: number;
  databaseVersion?: string;
  backupEngineAvailable?: boolean;
  encryptionActive?: boolean;
}

export interface SuperadminDataOverviewRpoRtoStatus {
  targetRpoMinutes: number;
  currentRpoMinutes: number | null;
  rpoStatus: 'COMPLIANT' | 'BREACHED' | 'NO_BACKUP';
  targetRtoMinutes: number;
  testedRtoMinutes: number | null;
  rtoStatus: 'COMPLIANT' | 'BREACHED' | 'NOT_TESTED';
  lastDrillPassRate: number | null; // percentage 0-100 or null if no drills run
  totalDrills?: number;
  completedBackupsCount?: number;
  nextScheduledDrill: string | null;
}

export interface SuperadminDataOverviewActivityItem {
  id: string;
  timestamp: string;
  type: 'BACKUP' | 'RESTORE' | 'EXPORT' | 'IMPORT' | 'ARCHIVE';
  title: string;
  details: string;
  tenantName?: string;
  status: 'SUCCESS' | 'IN_PROGRESS' | 'FAILED';
  durationSeconds: number;
  canDownload?: boolean;
  backupId?: string;
}

export interface SuperadminDataOverviewStorageCategory {
  category: string;
  sizeGb: number;
  sizeMb?: number;
  percentage: number;
  variant?: 'primary' | 'info' | 'success' | 'warning';
  colorHex?: string;
}
