// RESPONSIBILITY: Application service for export-management: enforces RBAC, validates payloads, verifies branch ownership, and delegates to local store repository.
// FLOW: Controllers -> SuperadminExportManagementService -> SuperadminExportManagementStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  ExportJobFilterSchema,
  ExportJobIdSchema,
  ExportJobRequestSchema,
  ExportResponseFormatSchema,
  type SuperadminActorContext,
  formatZodIssues,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-dto/superadmin-export-management.dto.js';
import {
  SuperadminExportManagementConflictException,
  SuperadminExportManagementInternalException,
  SuperadminExportManagementNotFoundException,
  SuperadminExportManagementValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';
import {
  type ExportBranchLookupItem,
  type ExportJobRecord,
  type ExportOverviewMetrics,
  type ExportTenantLookupItem,
  SuperadminExportManagementStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';
import { sanitizeExportError } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store-helpers.js';

export { ExportJobFilterSchema, ExportJobRequestSchema, ExportResponseFormatSchema, type SuperadminActorContext };

/** Application service for superadmin export jobs, lookups, cancellations, and download readiness checks. */
@Injectable()
export class SuperadminExportManagementService {
  constructor(private readonly repository: SuperadminExportManagementStoreRepository) {}

  private assertRepository(): SuperadminExportManagementStoreRepository {
    if (!this.repository) {
      throw new SuperadminExportManagementInternalException(
        'EXPORT.MANAGEMENT.REPOSITORY_UNAVAILABLE',
        'Export management repository is not registered.',
      );
    }
    return this.repository;
  }

  private parseJobId(id: string): string {
    const parsed = ExportJobIdSchema.safeParse(id);
    if (!parsed.success) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.INVALID_JOB_ID',
        'Export job id must be a valid UUID.',
      );
    }
    return parsed.data;
  }

  /** Validates optional ?format=json|rag query parameter. */
  validateResponseFormat(rawFormat?: string): 'json' | 'rag' | undefined {
    const parsed = ExportResponseFormatSchema.safeParse(rawFormat);
    if (!parsed.success) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.INVALID_FORMAT',
        formatZodIssues(parsed.error),
      );
    }
    return parsed.data;
  }

  /** Lists export jobs with validated filtering and pagination. */
  async list(
    actor: SuperadminActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ExportJobRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const parsedFilter = ExportJobFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.INVALID_FILTER',
        formatZodIssues(parsedFilter.error),
      );
    }
    return this.assertRepository().listAsync(parsedFilter.data);
  }

  /** Returns aggregated export job metrics from PostgreSQL. */
  async getOverview(actor: SuperadminActorContext): Promise<ExportOverviewMetrics> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    return this.assertRepository().getOverviewAsync();
  }

  /** Lists export jobs for the /jobs route. */
  async listJobs(
    actor: SuperadminActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ExportJobRecord[] }> {
    return this.list(actor, rawFilter);
  }

  /** Lists active tenant libraries available for export scoping. */
  async listTenants(actor: SuperadminActorContext): Promise<{ readonly total: number; readonly items: readonly ExportTenantLookupItem[] }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const items = await this.assertRepository().listTenantsAsync();
    return { total: items.length, items };
  }

  /** Lists active branches available for export scoping, optionally filtered by libraryId. */
  async listBranches(
    actor: SuperadminActorContext,
    libraryId?: string,
  ): Promise<{ readonly total: number; readonly items: readonly ExportBranchLookupItem[] }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    if (libraryId !== undefined && libraryId !== '') {
      const parsedLibraryId = ExportJobIdSchema.safeParse(libraryId);
      if (!parsedLibraryId.success) {
        throw new SuperadminExportManagementValidationException('EXPORT.MANAGEMENT.INVALID_LIBRARY_ID', 'libraryId must be a valid UUID.');
      }
      const items = await this.assertRepository().listBranchesAsync(parsedLibraryId.data);
      return { total: items.length, items };
    }
    const items = await this.assertRepository().listBranchesAsync();
    return { total: items.length, items };
  }

  /** Generates a real local CSV/JSON export artifact in PostgreSQL (verifies branch belongs to libraryId). */
  async requestExport(actor: SuperadminActorContext, rawInput: unknown): Promise<ExportJobRecord> {
    assertSuperadminActor(actor, 'superadmin.export.create', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const parsed = ExportJobRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminExportManagementValidationException('EXPORT.MANAGEMENT.INVALID_REQUEST', formatZodIssues(parsed.error));
    }
    const scope = parsed.data.scope ?? (parsed.data.branchId ? 'BRANCH' : 'TENANT');
    const libraryId = parsed.data.libraryId ?? parsed.data.tenantId ?? null;
    const branchId = parsed.data.branchId ?? null;
    const repo = this.assertRepository();
    if (scope === 'BRANCH' && branchId && libraryId) {
      const owns = await repo.branchBelongsToLibraryAsync(branchId, libraryId);
      if (!owns) {
        throw new SuperadminExportManagementValidationException(
          'EXPORT.MANAGEMENT.BRANCH_TENANT_MISMATCH',
          'branchId does not belong to the specified libraryId.',
        );
      }
    }
    const includeMedia = Boolean(parsed.data.includeMedia);
    if ((parsed.data.format === 'XLSX' || parsed.data.format === 'ZIP') && !libraryId) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.LIBRARY_REQUIRED',
        'libraryId is required for Excel (.xlsx) or ZIP exit handover exports.',
      );
    }
    const entities = parsed.data.entities ?? (parsed.data.dataset ? [parsed.data.dataset] : ['USAGE']);
    const dataset = parsed.data.dataset ?? (scope === 'BRANCH' ? 'USAGE' : 'AUDIT_LOGS');
    const jobId = randomUUID();
    const effectiveFormat = parsed.data.format === 'XLSX' && (scope === 'TENANT' || includeMedia) ? 'ZIP' : parsed.data.format;
    const processing = await repo.saveAsync({
      id: jobId, dataset, scope, format: effectiveFormat, status: 'PROCESSING',
      libraryId, branchId, entities, includeMedia, requestedBy: actor.actorId, reason: parsed.data.reason ?? null,
    });
    if (typeof repo.generateExportArtifactAsync !== 'function' || typeof repo.markReadyAsync !== 'function') {
      return processing;
    }
    try {
      const artifact = await repo.generateExportArtifactAsync({ jobId, format: effectiveFormat, scope, includeMedia, entities, libraryId, branchId });
      const ready = await repo.markReadyAsync(jobId, actor.actorId, artifact);
      return ready ?? processing;
    } catch (err) {
      if (err instanceof SuperadminExportManagementNotFoundException) {
        await repo.markFailedAsync?.(jobId, actor.actorId, 'EXPORT.MANAGEMENT.LIBRARY_NOT_FOUND');
        throw err;
      }
      const message = sanitizeExportError(err);
      await repo.markFailedAsync?.(jobId, actor.actorId, message);
      throw new SuperadminExportManagementInternalException('EXPORT.MANAGEMENT.GENERATION_FAILED', message);
    }
  }

  /** Cancels a QUEUED or PROCESSING export job. */
  async cancelExport(actor: SuperadminActorContext, rawId: string): Promise<ExportJobRecord> {
    assertSuperadminActor(actor, 'superadmin.export.cancel', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const id = this.parseJobId(rawId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminExportManagementNotFoundException('EXPORT.MANAGEMENT.NOT_FOUND', `Export job ${id} was not found.`);
    }
    const cancelled = await repo.cancelAsync(id, actor.actorId);
    if (!cancelled) {
      throw new SuperadminExportManagementConflictException(
        'EXPORT.MANAGEMENT.CANNOT_CANCEL',
        `Export job ${id} in status ${existing.status} cannot be cancelled.`,
      );
    }
    return cancelled;
  }

  /** Streams verified export artifact bytes when an export job is READY. */
  async downloadJob(actor: SuperadminActorContext, rawId: string): Promise<{
    readonly jobId: string; readonly status: string; readonly artifactRef: string;
    readonly sha256Checksum: string | null; readonly sizeBytes: number | null; readonly actorId: string;
    readonly buffer: Buffer; readonly fileName: string; readonly contentType: string;
  }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const id = this.parseJobId(rawId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminExportManagementNotFoundException('EXPORT.MANAGEMENT.NOT_FOUND', `Export job ${id} was not found.`);
    }
    if (existing.status !== 'READY' || !existing.artifactRef) {
      throw new SuperadminExportManagementConflictException(
        'EXPORT.MANAGEMENT.ARTIFACT_NOT_READY',
        `Export job ${id} is in status ${existing.status} and has no verified artifact ready for download.`,
      );
    }
    let file: { buffer: Buffer; fileName: string; contentType: string };
    try {
      file = await repo.readVerifiedArtifactAsync(existing.artifactRef, existing.format, existing.downloadFileName);
    } catch {
      throw new SuperadminExportManagementNotFoundException('EXPORT.MANAGEMENT.ARTIFACT_MISSING', `Export artifact file for job ${id} was not found on disk.`);
    }
    return {
      jobId: existing.id, status: existing.status, artifactRef: existing.artifactRef,
      sha256Checksum: existing.sha256Checksum, sizeBytes: existing.sizeBytes, actorId: actor.actorId,
      buffer: file.buffer, fileName: file.fileName, contentType: file.contentType,
    };
  }
}
