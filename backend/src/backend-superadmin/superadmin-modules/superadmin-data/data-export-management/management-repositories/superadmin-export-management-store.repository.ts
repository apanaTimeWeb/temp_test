// RESPONSIBILITY: Fail-closed PostgreSQL store repository for data-export-management (transactional writes + audit/outbox + read delegation).
// FLOW: SuperadminExportManagementService -> SuperadminExportManagementStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminExportManagementConflictException,
  SuperadminExportManagementInternalException,
  SuperadminExportManagementValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';
import {
  type ExitBundleResult,
  generateExitBundleArtifactAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-bundle.helper.js';
import { queryExportDatasetsAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.js';
import {
  type ExportArtifactResult,
  resolveExportFileMeta,
  resolveSafeExportPath,
  writeExportArtifactAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-engine.helper.js';
import { SuperadminExportManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-read.repository.js';
import { type ExportBranchLookupItem, type ExportJobFilter, type ExportJobRecord, type ExportJobRow, type ExportOverviewMetrics, type ExportTenantLookupItem, type QueryRunnerExecutor, getPgErrorCode, mapExportJobRow, normalizeUuidOrNull, unwrapReturningRows } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store-helpers.js';

export type { ExportBranchLookupItem, ExportJobFilter, ExportJobRecord, ExportOverviewMetrics, ExportTenantLookupItem };

const RETURNING_COLS = 'id, dataset, scope, format, status, library_id, branch_id, metadata, requested_by, reason, artifact_ref, sha256_checksum, size_bytes, created_at, updated_at';

/** Authoritative PostgreSQL store repository for export jobs (reads delegated cleanly to ReadRepository). */
@Injectable()
export class SuperadminExportManagementStoreRepository {
  private readonly reader: SuperadminExportManagementReadRepository;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {
    this.reader = new SuperadminExportManagementReadRepository(dataSource);
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) throw new SuperadminExportManagementInternalException('EXPORT.MANAGEMENT.DATASOURCE_UNAVAILABLE', 'PostgreSQL DataSource is not initialized for export management.');
    return this.dataSource;
  }
  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') return ds.transaction(async (m) => work(m as unknown as QueryRunnerExecutor));
    return work(ds as unknown as QueryRunnerExecutor);
  }
  private rethrowWriteError(error: unknown, code: string, message: string): never {
    if (error instanceof SuperadminExportManagementInternalException || error instanceof SuperadminExportManagementConflictException || error instanceof SuperadminExportManagementValidationException) throw error;
    const pgCode = getPgErrorCode(error);
    if (pgCode === '23505') throw new SuperadminExportManagementConflictException('EXPORT.MANAGEMENT.CONFLICT', 'Export job already exists.');
    if (pgCode === '22P02') throw new SuperadminExportManagementValidationException('EXPORT.MANAGEMENT.INVALID_ID', 'Invalid identifier syntax.');
    throw new SuperadminExportManagementInternalException(code, message);
  }
  private async writeAuditAndOutbox(executor: QueryRunnerExecutor, params: { actorId: string | null; operation: string; resourceId: string; libraryId: string | null; reason: string; detail: Record<string, unknown> }): Promise<void> {
    const candidateLibId = normalizeUuidOrNull(params.libraryId);
    let safeLibraryId: string | null = null;
    if (candidateLibId) {
      const libRows = (await executor.query('SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1', [candidateLibId])) as Array<{ id?: string }>;
      if (Array.isArray(libRows) && libRows.length > 0) safeLibraryId = candidateLibId;
    }
    await executor.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, library_id, reason, detail, created_at)
       VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', $3, NOW(), 'SUCCESS', 'EXPORT_JOB', $4::text, $5::uuid, $6, $7, NOW())`,
      [randomUUID(), normalizeUuidOrNull(params.actorId), params.operation, params.resourceId, safeLibraryId, params.reason, JSON.stringify(params.detail)],
    );
    await executor.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), params.operation, normalizeUuidOrNull(params.resourceId) ?? randomUUID(), JSON.stringify(params.detail)],
    );
  }

  listAsync(filter: ExportJobFilter = {}): Promise<{ readonly items: readonly ExportJobRecord[]; readonly total: number }> {
    return this.reader.listAsync(filter);
  }
  findByIdAsync(id: string): Promise<ExportJobRecord | null> { return this.reader.findByIdAsync(id); }
  getOverviewAsync(): Promise<ExportOverviewMetrics> { return this.reader.getOverviewAsync(); }
  listTenantsAsync(): Promise<readonly ExportTenantLookupItem[]> { return this.reader.listTenantsAsync(); }
  listBranchesAsync(libraryId?: string): Promise<readonly ExportBranchLookupItem[]> { return this.reader.listBranchesAsync(libraryId); }
  branchBelongsToLibraryAsync(branchId: string, libraryId: string): Promise<boolean> { return this.reader.branchBelongsToLibraryAsync(branchId, libraryId); }

  /** Persists a new queued export job together with transactional audit_logs and outbox_events. */
  async saveAsync(job: {
    readonly id: string; readonly dataset: string; readonly scope?: 'TENANT' | 'BRANCH'; readonly format: string;
    readonly status: string; readonly libraryId?: string | null; readonly branchId?: string | null;
    readonly entities?: readonly string[]; readonly includeMedia?: boolean; readonly requestedBy?: string | null; readonly reason?: string | null;
  }): Promise<ExportJobRecord> {
    const ds = this.assertDataSource();
    const metadata = { entities: job.entities && job.entities.length > 0 ? job.entities : [job.dataset], includeMedia: Boolean(job.includeMedia) };
    const scope = job.scope ?? (job.branchId ? 'BRANCH' : 'TENANT');
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = unwrapReturningRows<ExportJobRow>(await executor.query(
          `INSERT INTO public.superadmin_export_management_jobs
            (id, dataset, scope, format, status, library_id, branch_id, metadata, requested_by, reason, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, NOW(), NOW())
           RETURNING ${RETURNING_COLS}`,
          [job.id, job.dataset, scope, job.format, job.status, job.libraryId ?? null, job.branchId ?? null, JSON.stringify(metadata), job.requestedBy ?? null, job.reason ?? null],
        ));
        if (!rows[0]) throw new SuperadminExportManagementInternalException('EXPORT.MANAGEMENT.SAVE_FAILED', 'Export job persistence returned no row.');
        await this.writeAuditAndOutbox(executor, {
          actorId: job.requestedBy ?? null, operation: 'EXPORT.JOB.QUEUED', resourceId: job.id, libraryId: job.libraryId ?? null,
          reason: job.reason ?? `Queued ${scope} export (${job.format})`,
          detail: { id: job.id, dataset: job.dataset, format: job.format, scope, libraryId: job.libraryId ?? null, branchId: job.branchId ?? null, entities: metadata.entities },
        });
        return mapExportJobRow(rows[0]);
      });
    } catch (error) {
      this.rethrowWriteError(error, 'EXPORT.MANAGEMENT.SAVE_FAILED', 'Failed to persist export job to PostgreSQL.');
    }
  }

  async generateExportArtifactAsync(input: {
    readonly jobId: string; readonly format: string; readonly scope?: 'TENANT' | 'BRANCH'; readonly includeMedia?: boolean;
    readonly entities: readonly string[]; readonly libraryId: string | null; readonly branchId: string | null;
  }): Promise<ExportArtifactResult & Partial<Pick<ExitBundleResult, 'downloadFileName' | 'storedFormat' | 'mediaFileCount' | 'missingMediaCount'>>> {
    const ds = this.assertDataSource();
    if ((input.format === 'XLSX' || input.format === 'ZIP') && input.libraryId) {
      return generateExitBundleArtifactAsync({ ds, jobId: input.jobId, scope: input.scope ?? (input.branchId ? 'BRANCH' : 'TENANT'), libraryId: input.libraryId, branchId: input.branchId, includeMedia: Boolean(input.includeMedia), requestedFormat: input.format });
    }
    const datasetMap = await queryExportDatasetsAsync(ds, input.entities, input.libraryId, input.branchId);
    return writeExportArtifactAsync({ jobId: input.jobId, format: input.format, datasetMap });
  }
  async markReadyAsync(id: string, actorId: string | null, artifact: ExportArtifactResult & Partial<Pick<ExitBundleResult, 'downloadFileName' | 'storedFormat' | 'mediaFileCount' | 'missingMediaCount'>>): Promise<ExportJobRecord | null> {
    const ds = this.assertDataSource();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const metaPatch = JSON.stringify({ ...(artifact.downloadFileName ? { downloadFileName: artifact.downloadFileName } : {}), ...(artifact.mediaFileCount !== undefined ? { mediaFileCount: artifact.mediaFileCount, missingMediaCount: artifact.missingMediaCount ?? 0 } : {}) });
        const rows = unwrapReturningRows<ExportJobRow>(await executor.query(
          `UPDATE public.superadmin_export_management_jobs SET status = 'READY', format = COALESCE($5, format), artifact_ref = $2, sha256_checksum = $3, size_bytes = $4, metadata = COALESCE(metadata, '{}'::jsonb) || $6::jsonb, updated_at = NOW() WHERE id = $1 RETURNING ${RETURNING_COLS}`,
          [id, artifact.artifactRef, artifact.sha256Checksum, artifact.sizeBytes, artifact.storedFormat ?? null, metaPatch],
        ));
        if (!rows[0]) return null;
        await this.writeAuditAndOutbox(executor, { actorId, operation: 'EXPORT.JOB.READY', resourceId: rows[0].id, libraryId: rows[0].library_id, reason: `Generated export artifact ${artifact.downloadFileName ?? artifact.fileName} (${artifact.sizeBytes} bytes)`, detail: { id: rows[0].id, status: 'READY', artifactRef: artifact.artifactRef, downloadFileName: artifact.downloadFileName ?? artifact.fileName, sizeBytes: artifact.sizeBytes, sha256Checksum: artifact.sha256Checksum } });
        return mapExportJobRow(rows[0]);
      });
    } catch (error) {
      this.rethrowWriteError(error, 'EXPORT.MANAGEMENT.READY_FAILED', 'Failed to finalize export job in PostgreSQL.');
    }
  }

  /** Marks an export job FAILED with reason and audit trail. */
  async markFailedAsync(id: string, actorId: string | null, reason: string): Promise<void> {
    const ds = this.assertDataSource();
    await this.runWithTransaction(ds, async (executor) => {
      await executor.query(
        `UPDATE public.superadmin_export_management_jobs SET status = 'FAILED', reason = $2, updated_at = NOW() WHERE id = $1`,
        [id, reason.slice(0, 500)],
      );
      await this.writeAuditAndOutbox(executor, {
        actorId, operation: 'EXPORT.JOB.FAILED', resourceId: id, libraryId: null, reason, detail: { id, status: 'FAILED', reason },
      });
    }).catch(() => undefined);
  }

  async readVerifiedArtifactAsync(artifactRef: string, format: string, downloadFileName?: string | null): Promise<{ buffer: Buffer; fileName: string; contentType: string }> {
    const fullPath = resolveSafeExportPath(artifactRef);
    const buffer = await readFile(fullPath);
    const { contentType, ext } = resolveExportFileMeta(format);
    return { buffer, fileName: downloadFileName || artifactRef.split('/').pop() || `export.${ext}`, contentType };
  }

  /** Cancels a QUEUED or PROCESSING export job together with transactional audit_logs and outbox_events. */
  async cancelAsync(id: string, cancelledBy: string): Promise<ExportJobRecord | null> {
    const ds = this.assertDataSource();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = unwrapReturningRows<ExportJobRow>(await executor.query(
          `UPDATE public.superadmin_export_management_jobs
           SET status = 'CANCELLED', reason = COALESCE(reason, $2), updated_at = NOW()
           WHERE id = $1 AND status IN ('QUEUED', 'PROCESSING')
           RETURNING ${RETURNING_COLS}`,
          [id, `Cancelled by ${cancelledBy}`],
        ));
        if (!rows[0]) return null;
        await this.writeAuditAndOutbox(executor, {
          actorId: cancelledBy, operation: 'EXPORT.JOB.CANCELLED', resourceId: rows[0].id, libraryId: rows[0].library_id,
          reason: `Export job cancelled by ${cancelledBy}`,
          detail: { id: rows[0].id, status: 'CANCELLED', libraryId: rows[0].library_id, branchId: rows[0].branch_id ?? null },
        });
        return mapExportJobRow(rows[0]);
      });
    } catch (error) {
      this.rethrowWriteError(error, 'EXPORT.MANAGEMENT.CANCEL_FAILED', 'Failed to cancel export job in PostgreSQL.');
    }
  }
}
