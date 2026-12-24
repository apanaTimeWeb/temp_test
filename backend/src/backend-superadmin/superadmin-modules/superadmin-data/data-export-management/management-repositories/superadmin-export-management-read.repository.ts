// RESPONSIBILITY: Read-only PostgreSQL query helpers for data-export-management (jobs, overview, tenants, branches).
// FLOW: SuperadminExportManagementStoreRepository -> SuperadminExportManagementReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminExportManagementInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';
import {
  type ExportBranchLookupItem,
  type ExportJobFilter,
  type ExportJobRecord,
  type ExportJobRow,
  type ExportOverviewMetrics,
  type ExportTenantLookupItem,
  mapExportJobRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store-helpers.js';

const JOB_SELECT = `SELECT j.id, j.dataset, j.scope, j.format, j.status, j.library_id, l.name AS tenant_name,
  j.branch_id, b.name AS branch_name, j.metadata, j.requested_by, j.reason, j.artifact_ref,
  j.sha256_checksum, j.size_bytes, j.created_at, j.updated_at
FROM public.superadmin_export_management_jobs j
LEFT JOIN public.libraries l ON l.id = j.library_id AND l.deleted_at IS NULL
LEFT JOIN public.branches b ON b.id = j.branch_id AND b.deleted_at IS NULL`;

/** Read-only query repository for export jobs, overview metrics, and tenant/branch lookups. */
@Injectable()
export class SuperadminExportManagementReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for export management.',
      );
    }
    return this.dataSource;
  }

  private async runRead<T>(code: string, message: string, work: (ds: DataSource) => Promise<T>): Promise<T> {
    const ds = this.assertDataSource();
    try {
      return await work(ds);
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) throw error;
      throw new SuperadminExportManagementInternalException(code, message);
    }
  }

  /** Lists export jobs with parameterized filters, pagination, and deterministic tie-breaker. */
  async listAsync(filter: ExportJobFilter = {}): Promise<{ readonly items: readonly ExportJobRecord[]; readonly total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filter.dataset) { params.push(filter.dataset); conditions.push(`j.dataset = $${params.length}`); }
    if (filter.scope) { params.push(filter.scope); conditions.push(`COALESCE(j.scope, 'TENANT') = $${params.length}`); }
    if (filter.format) { params.push(filter.format); conditions.push(`j.format = $${params.length}`); }
    if (filter.status) { params.push(filter.status); conditions.push(`j.status = $${params.length}`); }
    if (filter.libraryId) { params.push(filter.libraryId); conditions.push(`j.library_id = $${params.length}`); }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;
    return this.runRead('EXPORT.MANAGEMENT.QUERY_FAILED', 'Failed to query export management jobs from PostgreSQL.', async (ds) => {
      const [countRows, rows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::bigint AS total FROM public.superadmin_export_management_jobs j ${whereClause}`, params) as Promise<ReadonlyArray<{ total: string | number }>>,
        ds.query(`${JOB_SELECT} ${whereClause} ORDER BY j.created_at DESC, j.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, limit, offset]) as Promise<ExportJobRow[]>,
      ]);
      return { items: rows.map(mapExportJobRow), total: Number(countRows[0]?.total ?? 0) };
    });
  }

  /** Loads a single export job by UUID. */
  async findByIdAsync(id: string): Promise<ExportJobRecord | null> {
    return this.runRead('EXPORT.MANAGEMENT.QUERY_FAILED', 'Failed to load export job from PostgreSQL.', async (ds) => {
      const rows = (await ds.query(`${JOB_SELECT} WHERE j.id = $1 LIMIT 1`, [id])) as ExportJobRow[];
      return rows[0] ? mapExportJobRow(rows[0]) : null;
    });
  }

  /** Computes exact export job metrics including true UTC today completed count. */
  async getOverviewAsync(): Promise<ExportOverviewMetrics> {
    return this.runRead('EXPORT.MANAGEMENT.OVERVIEW_FAILED', 'Failed to compute export management overview metrics from PostgreSQL.', async (ds) => {
      const rows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total_jobs,
           COUNT(*) FILTER (WHERE status = 'QUEUED')::bigint AS queued_jobs,
           COUNT(*) FILTER (WHERE status = 'PROCESSING')::bigint AS processing_jobs,
           COUNT(*) FILTER (WHERE status = 'READY')::bigint AS ready_jobs,
           COUNT(*) FILTER (WHERE status = 'READY' AND updated_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC'))::bigint AS completed_today_jobs,
           COUNT(*) FILTER (WHERE status = 'CANCELLED')::bigint AS cancelled_jobs,
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_jobs,
           COALESCE(SUM(COALESCE(size_bytes, 0)), 0)::bigint AS total_bytes
         FROM public.superadmin_export_management_jobs`,
      )) as ReadonlyArray<Record<string, string | number>>;
      const r = rows[0];
      const totalJobs = Number(r?.total_jobs ?? 0);
      const queuedJobs = Number(r?.queued_jobs ?? 0);
      const processingJobs = Number(r?.processing_jobs ?? 0);
      return {
        totalJobs, queuedJobs, processingJobs, readyJobs: Number(r?.ready_jobs ?? 0),
        cancelledJobs: Number(r?.cancelled_jobs ?? 0), failedJobs: Number(r?.failed_jobs ?? 0),
        activeJobsCount: queuedJobs + processingJobs,
        completedTodayCount: Number(r?.completed_today_jobs ?? 0),
        totalStorageUsedBytes: Number(r?.total_bytes ?? 0),
        totalExportsGenerated: totalJobs,
      };
    });
  }

  /** Lists active tenant libraries with REAL active row counts (members + seats + lockers + payments, NOT seat capacity). */
  async listTenantsAsync(): Promise<readonly ExportTenantLookupItem[]> {
    return this.runRead('EXPORT.MANAGEMENT.TENANT_LOOKUP_FAILED', 'Failed to load tenant libraries from PostgreSQL.', async (ds) => {
      const rows = (await ds.query(
        `SELECT l.id::text AS library_id, l.name, COALESCE(l.code, '') AS code, l.status,
           (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count,
           (
             (SELECT count(*)::int FROM public.admin_members m WHERE m.library_id = l.id AND m.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_seats s WHERE s.library_id = l.id AND s.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_lockers k WHERE k.library_id = l.id AND k.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_payments p WHERE p.library_id = l.id AND p.deleted_at IS NULL)
           )::int AS record_count
         FROM public.libraries l WHERE l.deleted_at IS NULL ORDER BY l.name ASC, l.id ASC LIMIT 200`,
      )) as ReadonlyArray<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.library_id), libraryId: String(row.library_id), name: String(row.name),
        code: String(row.code ?? ''), totalBranches: Number(row.branch_count ?? 0),
        recordCount: Number(row.record_count ?? 0), status: String(row.status),
      }));
    });
  }

  /** Lists active branches with REAL active row counts (members + seats + lockers + payments, NOT seat capacity). */
  async listBranchesAsync(libraryId?: string): Promise<readonly ExportBranchLookupItem[]> {
    return this.runRead('EXPORT.MANAGEMENT.BRANCH_LOOKUP_FAILED', 'Failed to load tenant branches from PostgreSQL.', async (ds) => {
      const params: unknown[] = [];
      const libraryFilter = libraryId ? (params.push(libraryId), 'AND b.library_id = $1') : '';
      const rows = (await ds.query(
        `SELECT b.id::text AS branch_id, b.library_id::text AS library_id, b.name, COALESCE(b.code, '') AS code,
           (
             (SELECT count(*)::int FROM public.admin_members m WHERE m.branch_id = b.id AND m.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_seats s WHERE s.branch_id = b.id AND s.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_lockers k WHERE k.branch_id = b.id AND k.deleted_at IS NULL) +
             (SELECT count(*)::int FROM public.admin_payments p WHERE p.branch_id = b.id AND p.deleted_at IS NULL)
           )::int AS record_count, b.status
         FROM public.branches b WHERE b.deleted_at IS NULL ${libraryFilter} ORDER BY b.name ASC, b.id ASC LIMIT 200`,
        params,
      )) as ReadonlyArray<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.branch_id), branchId: String(row.branch_id), tenantId: String(row.library_id),
        libraryId: String(row.library_id), name: String(row.name), code: String(row.code ?? ''),
        recordCount: Number(row.record_count ?? 0), status: String(row.status),
      }));
    });
  }

  /** Checks whether a branch exists and belongs to the given libraryId. */
  async branchBelongsToLibraryAsync(branchId: string, libraryId: string): Promise<boolean> {
    return this.runRead('EXPORT.MANAGEMENT.BRANCH_LOOKUP_FAILED', 'Failed to verify branch ownership in PostgreSQL.', async (ds) => {
      const rows = (await ds.query(
        `SELECT b.id FROM public.branches b WHERE b.id = $1::uuid AND b.library_id = $2::uuid AND b.deleted_at IS NULL LIMIT 1`,
        [branchId, libraryId],
      )) as ReadonlyArray<unknown>;
      return rows.length > 0;
    });
  }
}
