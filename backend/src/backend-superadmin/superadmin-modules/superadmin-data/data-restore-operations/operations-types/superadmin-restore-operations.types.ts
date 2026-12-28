// RESPONSIBILITY: Shared TypeScript interfaces and row shapes for data-restore-operations.
// FLOW: services/repositories/mappers -> superadmin-restore-operations.types.ts

export type RestoreOperationType = 'RESTORE' | 'SANDBOX_DRILL';

export interface RestoreOperationsOverviewDto {
  readonly totalSnapshots: number;
  readonly verifiedSnapshots: number;
  readonly lastDrillResult: {
    readonly status: 'PASSED' | 'VERIFICATION_ONLY' | 'RUNNING' | 'FAILED' | 'SCHEDULED' | 'NOT_TESTED';
    readonly simulatedRtoMinutes: number | null;
    readonly executedAt: string;
  };
  readonly tenantIsolationGuarantee: boolean;
}

export interface BackupSnapshotViewRecord {
  readonly id: string;
  readonly snapshotNumber: string;
  readonly scope: 'FULL' | 'INCREMENTAL' | 'TENANT_ISOLATED';
  readonly tenantId: string | null;
  readonly tenantName: string | null;
  readonly createdAt: string;
  readonly sizeBytes: number;
  readonly sha256Checksum: string;
  readonly encryptionAlgorithm: 'NONE' | 'AES-GCM-256' | 'CHACHA20-POLY1305';
  readonly storageLocation: string;
  readonly verificationStatus: 'VERIFIED' | 'TESTING' | 'FAILED' | 'UNTESTED';
  readonly lastDrillAt: string | null;
  readonly retentionExpiresAt: string;
  readonly metadata: {
    readonly totalRecords: number;
    readonly databaseVersion: string;
    readonly schemaMigrationVersion: string;
  };
}

export interface RestoreDrillViewRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly snapshotNumber: string;
  readonly executedAt: string;
  readonly durationSeconds: number;
  readonly status: 'PASSED' | 'VERIFICATION_ONLY' | 'RUNNING' | 'FAILED' | 'SCHEDULED' | 'NOT_TESTED';
  readonly simulatedRtoMinutes: number | null;
  readonly checksumMatch: boolean;
  readonly tenantIsolationPass: boolean;
  readonly notes: string;
  readonly operatorId: string;
}

export interface RestoreJobRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly targetLibraryId: string | null;
  readonly operationType: RestoreOperationType;
  readonly status: string;
  readonly reason: string;
  readonly actorId: string;
  readonly actorRole?: string;
  readonly checksumVerified: boolean;
  readonly createdAt: string;
}

export interface RestoreOperationRow {
  readonly id: string;
  readonly snapshot_id: string;
  readonly target_library_id: string | null;
  readonly operation_type: RestoreOperationType;
  readonly status: string;
  readonly reason: string;
  readonly actor_id: string;
  readonly checksum_verified: boolean;
  readonly created_at: Date | string;
}

export interface BackupSnapshotRow {
  readonly id: string;
  readonly scope?: string | null;
  readonly status?: string | null;
  readonly verification_status?: string | null;
  readonly snapshot_number?: string | null;
  readonly name?: string | null;
  readonly library_id?: string | null;
  readonly target_library_name?: string | null;
  readonly size_bytes?: string | number | null;
  readonly sha256_checksum?: string | null;
  readonly encryption_algorithm?: string | null;
  readonly storage_location?: string | null;
  readonly retention_expires_at?: string | null;
  readonly total_records?: number | null;
  readonly database_version?: string | null;
  readonly schema_migration_version?: string | null;
  readonly created_at?: Date | string | null;
  readonly updated_at: Date | string;
  readonly library_name: string | null;
  readonly restore_checksum_verified: boolean;
  readonly last_drill_at: Date | string | null;
}
