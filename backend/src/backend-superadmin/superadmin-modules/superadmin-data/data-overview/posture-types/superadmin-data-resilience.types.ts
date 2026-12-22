// RESPONSIBILITY: Shared TypeScript interfaces for data-overview posture, DR metrics, activity feed, storage breakdown, and commands.
// FLOW: services/repositories -> superadmin-data-resilience.types.ts

export interface DataResiliencePostureRecord {
  readonly rpoMinutes: number;
  readonly rtoMinutes: number;
  readonly multiRegionReplicaHealthy: boolean;
  readonly databaseBytes: number;
  readonly generatedAt: string;
}

export interface QuickBackupCommandRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly snapshotName?: string;
  readonly scope: string;
  readonly backupType?: 'FULL_PLATFORM' | 'TENANT_DATABASE_ONLY' | 'BLOB_STORAGE_ONLY';
  readonly encryptionMode?: 'AES_256_GCM';
  readonly dualRegionSync?: boolean;
  readonly reason?: string;
  readonly status: 'QUEUED';
  readonly actorId: string;
  readonly actorRole?: string;
  readonly createdAt: string;
}

export interface DataOverviewMetricsRecord {
  readonly platformDrScore: number;
  readonly activeSchedulesCount: number;
  readonly totalSnapshotsCount: number;
  readonly totalStorageUsedGb: number;
  readonly storageQuotaGb: number;
  readonly lastBackupTimestamp: string | null;
  readonly lastRestoreDrillTimestamp: string | null;
  readonly replicationHealth: 'OPTIMAL' | 'DEGRADED' | 'FAILED';
  readonly tenantIsolationIntegrity: 'VERIFIED_100_PERCENT' | 'ATTENTION_REQUIRED';
}

export interface DataOverviewRpoRtoRecord {
  readonly targetRpoMinutes: number;
  readonly currentRpoMinutes: number;
  readonly rpoStatus: 'COMPLIANT' | 'BREACHED';
  readonly targetRtoMinutes: number;
  readonly testedRtoMinutes: number;
  readonly rtoStatus: 'COMPLIANT' | 'BREACHED';
  readonly lastDrillPassRate: number;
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
}

export interface DataOverviewStorageCategoryRecord {
  readonly category: string;
  readonly sizeGb: number;
  readonly percentage: number;
  readonly variant: 'primary' | 'info' | 'success' | 'warning';
}

export interface RestoreDrillCommandRecord {
  readonly drillId: string;
  readonly snapshotId: string;
  readonly status: 'COMPLETED';
  readonly checksumVerified: boolean;
  readonly durationMs: number;
  readonly tablesVerified: number;
  readonly actorId: string;
  readonly executedAt: string;
}
