// RESPONSIBILITY: Shared types, row mapper, UUID normalizer, and PG error helper for data-export-management repositories (Rule 75 split).
// FLOW: Read/Store Repositories -> store-helpers -> typed export domain views

export interface ExportJobRecord {
  readonly id: string;
  readonly exportNumber: string;
  readonly scope: 'TENANT' | 'BRANCH';
  readonly dataset: string;
  readonly format: string;
  readonly status: string;
  readonly progressPercent: number;
  readonly libraryId: string | null;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly entities: readonly string[];
  readonly requestedBy: string | null;
  readonly reason: string | null;
  readonly artifactRef: string | null;
  readonly downloadUrl: string | null;
  readonly downloadFileName: string | null;
  readonly includeMedia: boolean;
  readonly sha256Checksum: string | null;
  readonly sizeBytes: number | null;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ExportJobFilter {
  readonly dataset?: string; readonly scope?: 'TENANT' | 'BRANCH'; readonly format?: string;
  readonly status?: string; readonly libraryId?: string; readonly page?: number; readonly limit?: number;
}
export interface ExportOverviewMetrics {
  readonly totalJobs: number; readonly queuedJobs: number; readonly processingJobs: number;
  readonly readyJobs: number; readonly cancelledJobs: number; readonly failedJobs: number;
  readonly activeJobsCount: number; readonly completedTodayCount: number;
  readonly totalStorageUsedBytes: number; readonly totalExportsGenerated: number;
}
export interface ExportTenantLookupItem {
  readonly id: string; readonly libraryId: string; readonly name: string; readonly code: string;
  readonly totalBranches: number; readonly recordCount: number; readonly status: string;
}
export interface ExportBranchLookupItem {
  readonly id: string; readonly branchId: string; readonly tenantId: string; readonly libraryId: string;
  readonly name: string; readonly code: string; readonly recordCount: number; readonly status: string;
}

export interface ExportJobRow {
  readonly id: string;
  readonly dataset: string;
  readonly scope?: string | null;
  readonly format: string;
  readonly status: string;
  readonly library_id: string | null;
  readonly tenant_name?: string | null;
  readonly branch_id?: string | null;
  readonly branch_name?: string | null;
  readonly metadata?: {
    entities?: string[];
    includeMedia?: boolean;
    downloadFileName?: string | null;
    mediaFileCount?: number;
    missingMediaCount?: number;
  } | null;
  readonly requested_by: string | null;
  readonly reason: string | null;
  readonly artifact_ref: string | null;
  readonly sha256_checksum: string | null;
  readonly size_bytes: string | number | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export type QueryRunnerExecutor = { query: (sql: string, params?: unknown[]) => Promise<unknown[]> };
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const normalizeUuidOrNull = (value?: string | null): string | null =>
  value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
export const getPgErrorCode = (error: unknown): string | undefined => {
  if (!error || typeof error !== 'object') return undefined;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === 'string') return direct;
  const driver = (error as { driverError?: { code?: unknown } }).driverError?.code;
  return typeof driver === 'string' ? driver : undefined;
};
/** Unwraps TypeORM/pg RETURNING results whether returned as `rows[]` or `[rows[], rowCount]`. */
export function unwrapReturningRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) return [];
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') return result[0] as T[];
  return result as T[];
}
const KNOWN_EXPORT_ERRORS = new Set(['EXPORT.MANAGEMENT.ARTIFACT_PATH_INVALID', 'EXPORT.MANAGEMENT.LIBRARY_NOT_FOUND']);
/** Prevents leaking raw SQL, column names, or filesystem paths in HTTP 500, DB reason, or audit logs. */
export function sanitizeExportError(error: unknown): string {
  const msg = error instanceof Error ? error.message.trim() : '';
  return KNOWN_EXPORT_ERRORS.has(msg) ? msg : 'Export artifact generation failed.';
}
/** Sanitizes library/branch display names for safe cross-OS Content-Disposition download filenames. */
export function sanitizeExportFileSegment(raw: string | null | undefined, fallback: string): string {
  const cleaned = String(raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}
export function mapExportJobRow(row: ExportJobRow): ExportJobRecord {
  const id = String(row.id);
  const createdIso = row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at);
  const updatedIso = row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at);
  const status = String(row.status);
  const entities = Array.isArray(row.metadata?.entities) && row.metadata.entities.length > 0 ? row.metadata.entities.map(String) : [String(row.dataset)];
  const includeMedia = Boolean(row.metadata?.includeMedia);
  const downloadFileName = typeof row.metadata?.downloadFileName === 'string' && row.metadata.downloadFileName.trim() ? row.metadata.downloadFileName.trim() : null;
  const createdMs = Date.parse(createdIso);
  return {
    id, exportNumber: `EXP-${id.slice(0, 8).toUpperCase()}`, scope: row.scope === 'BRANCH' || row.branch_id ? 'BRANCH' : 'TENANT',
    dataset: String(row.dataset), format: String(row.format), status, progressPercent: status === 'READY' ? 100 : status === 'PROCESSING' ? 50 : 0,
    libraryId: row.library_id ? String(row.library_id) : null, tenantId: row.library_id ? String(row.library_id) : '',
    tenantName: row.tenant_name ? String(row.tenant_name) : 'Platform', branchId: row.branch_id ? String(row.branch_id) : null,
    branchName: row.branch_name ? String(row.branch_name) : null, entities, requestedBy: row.requested_by ? String(row.requested_by) : null,
    reason: row.reason ? String(row.reason) : null, artifactRef: row.artifact_ref ? String(row.artifact_ref) : null,
    downloadUrl: status === 'READY' && row.artifact_ref ? `/api/v1/superadmin/data/exports/jobs/${id}/download` : null,
    downloadFileName, includeMedia,
    sha256Checksum: row.sha256_checksum ? String(row.sha256_checksum) : null, sizeBytes: row.size_bytes == null ? null : Number(row.size_bytes),
    expiresAt: Number.isFinite(createdMs) ? new Date(createdMs + 7 * 24 * 60 * 60 * 1000).toISOString() : updatedIso,
    createdAt: createdIso, updatedAt: updatedIso,
  };
}
