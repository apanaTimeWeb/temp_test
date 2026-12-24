// RESPONSIBILITY: Shared TypeScript interfaces for data-overview posture, DR metrics, activity feed, storage breakdown, and local backup commands.
// FLOW: services/repositories -> superadmin-data-resilience.types.ts

export interface DataResiliencePostureRecord {
  readonly rpoMinutes: number | null;
  readonly rtoMinutes: number | null;
  readonly replicaCount: number;
  readonly multiRegionReplicaHealthy: boolean;
  readonly databaseBytes: number;
  readonly databaseVersion: string;
  readonly backupEngineAvailable: boolean;
  readonly generatedAt: string;
}

export interface QuickBackupCommandRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly snapshotName?: string;
  readonly scope: string;
  readonly backupType?: 'FULL_PLATFORM' | 'TENANT_DATABASE_ONLY' | 'BLOB_STORAGE_ONLY';
  readonly encryptionMode?: 'AES_256_GCM' | 'NONE';
  readonly dualRegionSync?: boolean;
  readonly reason?: string;
  readonly status: 'QUEUED' | 'COMPLETED' | 'FAILED';
  readonly sizeBytes?: number;
  readonly sha256Checksum?: string;
  readonly durationSeconds?: number;
  readonly storageLocation?: string;
  readonly verificationStatus?: string;
  readonly actorId: string;
  readonly actorRole?: string;
  readonly createdAt: string;
}

export interface DataOverviewMetricsRecord {
  readonly platformDrScore: number;
  readonly activeSchedulesCount: number;
  readonly totalSnapshotsCount: number;
  readonly queuedSnapshotsCount: number;
  readonly totalStorageUsedGb: number;
  readonly totalStorageUsedMb: number;
  readonly storageQuotaGb: number | null;
  readonly lastBackupTimestamp: string | null;
  readonly lastRestoreDrillTimestamp: string | null;
  readonly replicationHealth: 'OPTIMAL' | 'SINGLE_NODE' | 'DEGRADED' | 'FAILED';
  readonly tenantIsolationIntegrity: 'VERIFIED' | 'NOT_VERIFIED' | 'ATTENTION_REQUIRED';
  readonly replicaCount: number;
  readonly databaseVersion: string;
  readonly backupEngineAvailable: boolean;
  readonly encryptionActive: boolean;
}

export interface DataOverviewRpoRtoRecord {
  readonly targetRpoMinutes: number;
  readonly currentRpoMinutes: number | null;
  readonly rpoStatus: 'COMPLIANT' | 'BREACHED' | 'NO_BACKUP';
  readonly targetRtoMinutes: number;
  readonly testedRtoMinutes: number | null;
  readonly rtoStatus: 'COMPLIANT' | 'BREACHED' | 'NOT_TESTED';
  readonly lastDrillPassRate: number | null;
  readonly totalDrills: number;
  readonly completedBackupsCount: number;
  readonly nextScheduledDrill: string | null;
}

export interface DataOverviewActivityRecord {
  readonly id: string;
  readonly timestamp: string;
  readonly type: 'BACKUP' | 'RESTORE' | 'EXPORT' | 'IMPORT' | 'ARCHIVE';
  readonly title: string;
  readonly details: string;
  readonly tenantName?: string;
  readonly status: 'SUCCESS' | 'IN_PROGRESS' | 'FAILED';
  readonly durationSeconds: number;
  readonly canDownload?: boolean;
  readonly backupId?: string;
}

export interface DataOverviewStorageCategoryRecord {
  readonly category: string;
  readonly sizeGb: number;
  readonly sizeMb: number;
  readonly percentage: number;
  readonly variant: 'primary' | 'info' | 'success' | 'warning';
}

export interface RestoreDrillCommandRecord {
  readonly drillId: string;
  readonly snapshotId: string;
  readonly status: 'COMPLETED' | 'FAILED';
  readonly checksumVerified: boolean;
  readonly durationMs: number;
  readonly tablesVerified: number;
  readonly actorId: string;
  readonly executedAt: string;
}
