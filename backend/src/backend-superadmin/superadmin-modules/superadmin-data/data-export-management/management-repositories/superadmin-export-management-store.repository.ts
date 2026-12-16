// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-export-management (Rule 7).
// FLOW: SuperadminExportManagementService -> SuperadminExportManagementStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminExportManagementInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';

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
  readonly sha256Checksum: string | null;
  readonly sizeBytes: number | null;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ExportJobFilter {
  readonly dataset?: string;
  readonly scope?: 'TENANT' | 'BRANCH';
  readonly format?: string;
  readonly status?: string;
  readonly libraryId?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ExportOverviewMetrics {
  readonly totalJobs: number;
  readonly queuedJobs: number;
  readonly processingJobs: number;
  readonly readyJobs: number;
  readonly cancelledJobs: number;
  readonly failedJobs: number;
  readonly activeJobsCount: number;
  readonly completedTodayCount: number;
  readonly totalStorageUsedBytes: number;
  readonly totalExportsGenerated: number;
}

export interface ExportTenantLookupItem {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly code: string;
  readonly totalBranches: number;
  readonly recordCount: number;
  readonly status: string;
}

export interface ExportBranchLookupItem {
  readonly id: string;
  readonly branchId: string;
  readonly tenantId: string;
  readonly libraryId: string;
  readonly name: string;
  readonly code: string;
  readonly recordCount: number;
  readonly status: string;
}

interface ExportJobRow {
  readonly id: string;
  readonly dataset: string;
  readonly scope?: string | null;
  readonly format: string;
  readonly status: string;
  readonly library_id: string | null;
  readonly tenant_name?: string | null;
  readonly branch_id?: string | null;
  readonly branch_name?: string | null;
  readonly metadata?: { entities?: string[] } | null;
  readonly requested_by: string | null;
  readonly reason: string | null;
  readonly artifact_ref: string | null;
  readonly sha256_checksum: string | null;
  readonly size_bytes: string | number | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuidOrNull(value?: string | null): string | null {
  return value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
}

type QueryRunnerExecutor = {
  query: (sql: string, params?: unknown[]) => Promise<unknown[]>;
};

/**
 * superadmin-export-management-store.repository implementation.
 */
@Injectable()
export class SuperadminExportManagementStoreRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for export management.',
      );
    }
    return this.dataSource;
  }

  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') {
      return ds.transaction(async (manager) => work(manager as unknown as QueryRunnerExecutor));
    }
    return work(ds as unknown as QueryRunnerExecutor);
  }

  private mapRow(row: ExportJobRow): ExportJobRecord {
    const id = String(row.id);
    const createdIso = row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at);
    const updatedIso = row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at);
    const status = String(row.status);
    const scope: 'TENANT' | 'BRANCH' = row.scope === 'BRANCH' || row.branch_id ? 'BRANCH' : 'TENANT';
    const entities =
      Array.isArray(row.metadata?.entities) && row.metadata.entities.length > 0
        ? row.metadata.entities.map(String)
        : [String(row.dataset)];
    const createdMs = Date.parse(createdIso);
    const expiresAt = Number.isFinite(createdMs)
      ? new Date(createdMs + 7 * 24 * 60 * 60 * 1000).toISOString()
      : updatedIso;
    return {
      id,
      exportNumber: `EXP-${id.slice(0, 8).toUpperCase()}`,
      scope,
      dataset: String(row.dataset),
      format: String(row.format),
      status,
      progressPercent: status === 'READY' ? 100 : status === 'PROCESSING' ? 50 : 0,
      libraryId: row.library_id ? String(row.library_id) : null,
      tenantId: row.library_id ? String(row.library_id) : '',
      tenantName: row.tenant_name ? String(row.tenant_name) : 'Platform',
      branchId: row.branch_id ? String(row.branch_id) : null,
      branchName: row.branch_name ? String(row.branch_name) : null,
      entities,
      requestedBy: row.requested_by ? String(row.requested_by) : null,
      reason: row.reason ? String(row.reason) : null,
      artifactRef: row.artifact_ref ? String(row.artifact_ref) : null,
      downloadUrl: status === 'READY' && row.artifact_ref ? `/api/v1/superadmin/data/exports/jobs/${id}/download` : null,
      sha256Checksum: row.sha256_checksum ? String(row.sha256_checksum) : null,
      sizeBytes: row.size_bytes === null || row.size_bytes === undefined ? null : Number(row.size_bytes),
      expiresAt,
      createdAt: createdIso,
      updatedAt: updatedIso,
    };
  }

  async listAsync(filter: ExportJobFilter = {}): Promise<{ readonly items: readonly ExportJobRecord[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.dataset) {
      params.push(filter.dataset);
      conditions.push(`j.dataset = $${params.length}`);
    }
    if (filter.scope) {
      params.push(filter.scope);
      conditions.push(`COALESCE(j.scope, 'TENANT') = $${params.length}`);
    }
    if (filter.format) {
      params.push(filter.format);
      conditions.push(`j.format = $${params.length}`);
    }
    if (filter.status) {
      params.push(filter.status);
      conditions.push(`j.status = $${params.length}`);
    }
    if (filter.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`j.library_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total FROM public.superadmin_export_management_jobs j ${whereClause}`,
        params,
      )) as ReadonlyArray<{ total: string | number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const queryParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT j.id, j.dataset, j.scope, j.format, j.status, j.library_id, l.name AS tenant_name,
                j.branch_id, b.name AS branch_name, j.metadata,
                j.requested_by, j.reason, j.artifact_ref, j.sha256_checksum, j.size_bytes, j.created_at, j.updated_at
         FROM public.superadmin_export_management_jobs j
         LEFT JOIN public.libraries l ON l.id = j.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = j.branch_id AND b.deleted_at IS NULL
         ${whereClause}
         ORDER BY j.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        queryParams,
      )) as ExportJobRow[];

      return {
        items: rows.map((row) => this.mapRow(row)),
        total,
      };
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.QUERY_FAILED',
        'Failed to query export management jobs from PostgreSQL.',
      );
    }
  }

  async findByIdAsync(id: string): Promise<ExportJobRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT j.id, j.dataset, j.scope, j.format, j.status, j.library_id, l.name AS tenant_name,
                j.branch_id, b.name AS branch_name, j.metadata,
                j.requested_by, j.reason, j.artifact_ref, j.sha256_checksum, j.size_bytes, j.created_at, j.updated_at
         FROM public.superadmin_export_management_jobs j
         LEFT JOIN public.libraries l ON l.id = j.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = j.branch_id AND b.deleted_at IS NULL
         WHERE j.id = $1
         LIMIT 1`,
        [id],
      )) as ExportJobRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.QUERY_FAILED',
        'Failed to load export job from PostgreSQL.',
      );
    }
  }

  async saveAsync(job: {
    readonly id: string;
    readonly dataset: string;
    readonly scope?: 'TENANT' | 'BRANCH';
    readonly format: string;
    readonly status: string;
    readonly libraryId?: string | null;
    readonly branchId?: string | null;
    readonly entities?: readonly string[];
    readonly requestedBy?: string | null;
    readonly reason?: string | null;
  }): Promise<ExportJobRecord> {
    const ds = this.assertDataSource();
    const metadata = { entities: job.entities && job.entities.length > 0 ? job.entities : [job.dataset] };
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_export_management_jobs
            (id, dataset, scope, format, status, library_id, branch_id, metadata, requested_by, reason, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, NOW(), NOW())
           RETURNING id, dataset, scope, format, status, library_id, branch_id, metadata, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at`,
          [
            job.id,
            job.dataset,
            job.scope ?? (job.branchId ? 'BRANCH' : 'TENANT'),
            job.format,
            job.status,
            job.libraryId ?? null,
            job.branchId ?? null,
            JSON.stringify(metadata),
            job.requestedBy ?? null,
            job.reason ?? null,
          ],
        )) as ExportJobRow[];
        const row = rows[0];
        if (!row) {
          throw new SuperadminExportManagementInternalException(
            'EXPORT.MANAGEMENT.SAVE_FAILED',
            'Export job persistence returned no row.',
          );
        }
        await executor.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, library_id, reason, detail, created_at
           ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', 'EXPORT.JOB.QUEUED', NOW(), 'SUCCESS', 'EXPORT_JOB', $3::uuid, $4::uuid, $5, $6, NOW())`,
          [
            randomUUID(),
            normalizeUuidOrNull(job.requestedBy),
            normalizeUuidOrNull(job.id),
            normalizeUuidOrNull(job.libraryId),
            job.reason ?? `Queued ${job.scope ?? 'TENANT'} export (${job.format})`,
            JSON.stringify({ dataset: job.dataset, format: job.format, scope: job.scope ?? 'TENANT', entities: metadata.entities }),
          ],
        );
        await executor.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           ) VALUES ($1::uuid, $2::uuid, 'EXPORT.JOB.QUEUED', $3, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
          [
            randomUUID(),
            randomUUID(),
            normalizeUuidOrNull(job.id) ?? randomUUID(),
            JSON.stringify({ id: job.id, scope: job.scope ?? 'TENANT', format: job.format, libraryId: job.libraryId ?? null, branchId: job.branchId ?? null, entities: metadata.entities }),
          ],
        );
        return this.mapRow(row);
      });
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.SAVE_FAILED',
        'Failed to persist export job to PostgreSQL.',
      );
    }
  }

  async cancelAsync(id: string, cancelledBy: string): Promise<ExportJobRecord | null> {
    const ds = this.assertDataSource();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `UPDATE public.superadmin_export_management_jobs
           SET status = 'CANCELLED',
               reason = COALESCE(reason, $2),
               updated_at = NOW()
           WHERE id = $1
             AND status IN ('QUEUED', 'PROCESSING')
           RETURNING id, dataset, scope, format, status, library_id, branch_id, metadata, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at`,
          [id, `Cancelled by ${cancelledBy}`],
        )) as ExportJobRow[];
        const row = rows[0];
        if (!row) return null;
        await executor.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, library_id, reason, created_at
           ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', 'EXPORT.JOB.CANCELLED', NOW(), 'SUCCESS', 'EXPORT_JOB', $3::uuid, $4::uuid, $5, NOW())`,
          [
            randomUUID(),
            normalizeUuidOrNull(cancelledBy),
            normalizeUuidOrNull(row.id),
            normalizeUuidOrNull(row.library_id),
            `Export job cancelled by ${cancelledBy}`,
          ],
        );
        return this.mapRow(row);
      });
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.CANCEL_FAILED',
        'Failed to cancel export job in PostgreSQL.',
      );
    }
  }

  async getOverviewAsync(): Promise<ExportOverviewMetrics> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT
           COUNT(*)::bigint AS total_jobs,
           COUNT(*) FILTER (WHERE status = 'QUEUED')::bigint AS queued_jobs,
           COUNT(*) FILTER (WHERE status = 'PROCESSING')::bigint AS processing_jobs,
           COUNT(*) FILTER (WHERE status = 'READY')::bigint AS ready_jobs,
           COUNT(*) FILTER (WHERE status = 'CANCELLED')::bigint AS cancelled_jobs,
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_jobs,
           COALESCE(SUM(COALESCE(size_bytes, 0)), 0)::bigint AS total_bytes
         FROM public.superadmin_export_management_jobs`,
      )) as ReadonlyArray<{
        total_jobs: string | number;
        queued_jobs: string | number;
        processing_jobs: string | number;
        ready_jobs: string | number;
        cancelled_jobs: string | number;
        failed_jobs: string | number;
        total_bytes: string | number;
      }>;
      const row = rows[0];
      const totalJobs = Number(row?.total_jobs ?? 0);
      const queuedJobs = Number(row?.queued_jobs ?? 0);
      const processingJobs = Number(row?.processing_jobs ?? 0);
      const readyJobs = Number(row?.ready_jobs ?? 0);
      return {
        totalJobs,
        queuedJobs,
        processingJobs,
        readyJobs,
        cancelledJobs: Number(row?.cancelled_jobs ?? 0),
        failedJobs: Number(row?.failed_jobs ?? 0),
        activeJobsCount: queuedJobs + processingJobs,
        completedTodayCount: readyJobs,
        totalStorageUsedBytes: Number(row?.total_bytes ?? 0),
        totalExportsGenerated: totalJobs,
      };
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.OVERVIEW_FAILED',
        'Failed to compute export management overview metrics from PostgreSQL.',
      );
    }
  }

  async listTenantsAsync(): Promise<readonly ExportTenantLookupItem[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT l.id::text AS library_id, l.name, COALESCE(l.code, '') AS code, l.status,
                (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count,
                COALESCE((SELECT SUM(COALESCE(b.capacity, 0))::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL), 0) AS record_count
         FROM public.libraries l
         WHERE l.deleted_at IS NULL
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as ReadonlyArray<{
        library_id: string;
        name: string;
        code?: string;
        status: string;
        branch_count?: number;
        record_count?: number;
      }>;
      return rows.map((row) => ({
        id: String(row.library_id),
        libraryId: String(row.library_id),
        name: String(row.name),
        code: String(row.code ?? ''),
        totalBranches: Number(row.branch_count ?? 0),
        recordCount: Number(row.record_count ?? 0),
        status: String(row.status),
      }));
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.TENANT_LOOKUP_FAILED',
        'Failed to load tenant libraries from PostgreSQL.',
      );
    }
  }

  async listBranchesAsync(libraryId?: string): Promise<readonly ExportBranchLookupItem[]> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const libraryFilter = libraryId
        ? (() => {
            params.push(libraryId);
            return `AND b.library_id = $1`;
          })()
        : '';
      const rows = (await ds.query(
        `SELECT b.id::text AS branch_id, b.library_id::text AS library_id, b.name, COALESCE(b.code, '') AS code,
                COALESCE(b.capacity, 0)::int AS record_count, b.status
         FROM public.branches b
         WHERE b.deleted_at IS NULL ${libraryFilter}
         ORDER BY b.name ASC
         LIMIT 200`,
        params,
      )) as ReadonlyArray<{
        branch_id: string;
        library_id: string;
        name: string;
        code?: string;
        record_count?: number;
        status: string;
      }>;
      return rows.map((row) => ({
        id: String(row.branch_id),
        branchId: String(row.branch_id),
        tenantId: String(row.library_id),
        libraryId: String(row.library_id),
        name: String(row.name),
        code: String(row.code ?? ''),
        recordCount: Number(row.record_count ?? 0),
        status: String(row.status),
      }));
    } catch (error) {
      if (error instanceof SuperadminExportManagementInternalException) {
        throw error;
      }
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.BRANCH_LOOKUP_FAILED',
        'Failed to load tenant branches from PostgreSQL.',
      );
    }
  }
}
