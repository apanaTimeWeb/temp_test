// RESPONSIBILITY: Shared TypeScript interfaces/contracts for superadmin-import-migration records, filters, and DB row shapes.
// FLOW: services/repositories -> superadmin-import-migration.types.ts

export interface ImportValidationIssueRecord {
  readonly rowNumber: number;
  readonly field: string;
  readonly message: string;
  readonly severity: 'ERROR' | 'WARNING' | 'DUPLICATE';
  readonly errorCode?: string;
  readonly duplicateIdentifier?: string | null;
}

export interface ImportBatchRecord {
  readonly id: string;
  readonly batchNumber: string;
  readonly libraryId: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly entityType: string;
  readonly originalFileName: string;
  readonly fileSizeBytes: number;
  readonly duplicateStrategy: string;
  readonly rowCount: number;
  readonly totalRecords: number;
  readonly importedRecords: number;
  readonly failedRecords: number;
  readonly duplicateRecords: number;
  readonly status: string;
  readonly rollbackSnapshotId: string | null;
  readonly errorCsvUrl: string | null;
  readonly executionMode: string;
  readonly requestedBy: string | null;
  readonly operatorId: string;
  readonly rolledBackBy: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly completedAt: string | null;
}

export interface PreflightValidationResultRecord extends ImportBatchRecord {
  readonly preflightId: string;
  readonly fileName: string;
  readonly totalRows: number;
  readonly validRows: number;
  readonly invalidRows: number;
  readonly duplicateRows: number;
  readonly issues: readonly ImportValidationIssueRecord[];
  readonly canProceed: boolean;
}

export interface ImportBatchFilter {
  readonly libraryId?: string;
  readonly entityType?: string;
  readonly status?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ImportOverviewMetrics {
  readonly totalBatches: number;
  readonly validatedBatches: number;
  readonly committedBatches: number;
  readonly rolledBackBatches: number;
  readonly failedBatches: number;
  readonly totalBatchesRun: number;
  readonly totalRecordsIngested: number;
  readonly lastMigrationAt: string | null;
  readonly activeRollbackSnapshotsCount: number;
}

export interface ImportBranchOption {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly code: string;
  readonly status: string;
}

export interface OverwrittenRowSnapshot {
  readonly table: 'admin_members' | 'admin_seats' | 'admin_lockers' | 'admin_payments';
  readonly id: string;
  readonly previous: Record<string, unknown>;
}

export interface CommitExecutionMeta {
  readonly insertedIds: readonly string[];
  readonly overwrittenRows: readonly OverwrittenRowSnapshot[];
  readonly insertedCount: number;
  readonly overwrittenCount: number;
  readonly skippedCount: number;
}

export interface ImportBatchRow {
  readonly id: string;
  readonly library_id: string;
  readonly tenant_name?: string | null;
  readonly entity_type: string;
  readonly row_count: number | string;
  readonly status: string;
  readonly requested_by: string | null;
  readonly rolled_back_by: string | null;
  readonly batch_number?: string | null;
  readonly original_file_name?: string | null;
  readonly file_size_bytes?: number | string | null;
  readonly duplicate_strategy?: string | null;
  readonly total_records?: number | string | null;
  readonly imported_records?: number | string | null;
  readonly failed_records?: number | string | null;
  readonly duplicate_records?: number | string | null;
  readonly rollback_snapshot_id?: string | null;
  readonly completed_at?: Date | string | null;
  readonly error_count?: number | string | null;
  readonly metadata?: Record<string, unknown> | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface ImportErrorRow {
  readonly batch_id: string;
  readonly row_number: number | string;
  readonly field_name: string;
  readonly error_code: string;
  readonly error_message: string;
  readonly severity?: string | null;
  readonly duplicate_identifier?: string | null;
  readonly created_at: Date | string;
}

export interface AuditOutboxContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly libraryId: string;
  readonly eventType: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly detail?: string | null;
}
