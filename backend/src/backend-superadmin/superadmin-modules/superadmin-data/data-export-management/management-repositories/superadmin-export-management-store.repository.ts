// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-export-management (Rule 7).
// FLOW: SuperadminExportManagementService -> SuperadminExportManagementStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminExportManagementInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';

export interface ExportJobRecord {
  readonly id: string;
  readonly dataset: string;
  readonly format: string;
  readonly status: string;
  readonly libraryId: string | null;
  readonly requestedBy: string | null;
  readonly reason: string | null;
  readonly artifactRef: string | null;
  readonly sha256Checksum: string | null;
  readonly sizeBytes: number | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ExportJobFilter {
  readonly dataset?: string;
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
  readonly activeJobsCount?: number;
  readonly completedTodayCount?: number;
  readonly totalStorageUsedBytes?: number;
  readonly totalExportsGenerated?: number;
}

export interface ExportTenantLookupItem {
  readonly libraryId: string;
  readonly name: string;
  readonly status: string;
}

export interface ExportBranchLookupItem {
  readonly branchId: string;
  readonly libraryId: string;
  readonly name: string;
  readonly status: string;
}

interface ExportJobRow {
  readonly id: string;
  readonly dataset: string;
  readonly format: string;
  readonly status: string;
  readonly library_id: string | null;
  readonly requested_by: string | null;
  readonly reason: string | null;
  readonly artifact_ref: string | null;
  readonly sha256_checksum: string | null;
  readonly size_bytes: string | number | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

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

  private mapRow(row: ExportJobRow): ExportJobRecord {
    return {
      id: String(row.id),
      dataset: String(row.dataset),
      format: String(row.format),
      status: String(row.status),
      libraryId: row.library_id ? String(row.library_id) : null,
      requestedBy: row.requested_by ? String(row.requested_by) : null,
      reason: row.reason ? String(row.reason) : null,
      artifactRef: row.artifact_ref ? String(row.artifact_ref) : null,
      sha256Checksum: row.sha256_checksum ? String(row.sha256_checksum) : null,
      sizeBytes: row.size_bytes === null || row.size_bytes === undefined ? null : Number(row.size_bytes),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  async listAsync(filter: ExportJobFilter = {}): Promise<{ readonly items: readonly ExportJobRecord[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.dataset) {
      params.push(filter.dataset);
      conditions.push(`dataset = $${params.length}`);
    }
    if (filter.format) {
      params.push(filter.format);
      conditions.push(`format = $${params.length}`);
    }
    if (filter.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filter.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`library_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total FROM public.superadmin_export_management_jobs ${whereClause}`,
        params,
      )) as ReadonlyArray<{ total: string | number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const queryParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT id, dataset, format, status, library_id, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at
         FROM public.superadmin_export_management_jobs
         ${whereClause}
         ORDER BY created_at DESC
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
        `SELECT id, dataset, format, status, library_id, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at
         FROM public.superadmin_export_management_jobs
         WHERE id = $1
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
    readonly format: string;
    readonly status: string;
    readonly libraryId?: string | null;
    readonly requestedBy?: string | null;
    readonly reason?: string | null;
  }): Promise<ExportJobRecord> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_export_management_jobs
          (id, dataset, format, status, library_id, requested_by, reason, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
         RETURNING id, dataset, format, status, library_id, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at`,
        [
          job.id,
          job.dataset,
          job.format,
          job.status,
          job.libraryId ?? null,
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
      return this.mapRow(row);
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
      const rows = (await ds.query(
        `UPDATE public.superadmin_export_management_jobs
         SET status = 'CANCELLED',
             reason = COALESCE(reason, $2),
             updated_at = NOW()
         WHERE id = $1
           AND status IN ('QUEUED', 'PROCESSING')
         RETURNING id, dataset, format, status, library_id, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at`,
        [id, `Cancelled by ${cancelledBy}`],
      )) as ExportJobRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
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
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_jobs
         FROM public.superadmin_export_management_jobs`,
      )) as ReadonlyArray<{
        total_jobs: string | number;
        queued_jobs: string | number;
        processing_jobs: string | number;
        ready_jobs: string | number;
        cancelled_jobs: string | number;
        failed_jobs: string | number;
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
        totalStorageUsedBytes: 0,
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
        `SELECT id AS library_id, name, status
         FROM public.libraries
         WHERE deleted_at IS NULL
         ORDER BY name ASC
         LIMIT 200`,
      )) as ReadonlyArray<{ library_id: string; name: string; status: string }>;
      return rows.map((row) => ({
        libraryId: String(row.library_id),
        name: String(row.name),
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
            return `AND library_id = $1`;
          })()
        : '';
      const rows = (await ds.query(
        `SELECT id AS branch_id, library_id, name, status
         FROM public.branches
         WHERE deleted_at IS NULL ${libraryFilter}
         ORDER BY name ASC
         LIMIT 200`,
        params,
      )) as ReadonlyArray<{ branch_id: string; library_id: string; name: string; status: string }>;
      return rows.map((row) => ({
        branchId: String(row.branch_id),
        libraryId: String(row.library_id),
        name: String(row.name),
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
