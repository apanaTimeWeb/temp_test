// RESPONSIBILITY: Application service for export-management (export management): orchestrates SuperadminExportManagementStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminExportManagementCommandController | SuperadminExportManagementQueryController -> SuperadminExportManagementService -> SuperadminExportManagementStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminExportManagementConflictException,
  SuperadminExportManagementInternalException,
  SuperadminExportManagementNotFoundException,
  SuperadminExportManagementValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';
import {
  ExportBranchLookupItem,
  ExportJobRecord,
  ExportOverviewMetrics,
  ExportTenantLookupItem,
  SuperadminExportManagementStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';

export const ExportJobRequestSchema = z
  .object({
    dataset: z.enum(['SUBSCRIPTIONS', 'INVOICES', 'USAGE', 'AUDIT_LOGS']).optional(),
    scope: z.enum(['TENANT', 'BRANCH']).optional(),
    format: z.enum(['CSV', 'JSON', 'XLSX', 'ENCRYPTED_ZIP', 'CSV_ARCHIVE', 'SQL_DUMP']),
    libraryId: z.string().uuid().optional(),
    tenantId: z.string().uuid().optional(),
    branchId: z.string().uuid().nullable().optional(),
    entities: z.array(z.string().trim().min(1).max(64)).min(1).optional(),
    encryptionPassword: z.string().max(128).nullable().optional(),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .refine(
    (v) => Boolean(v.dataset) || Boolean(v.scope && (v.tenantId || v.libraryId)),
    { message: 'Either dataset or scope + tenantId/libraryId must be provided' },
  )
  .refine(
    (v) => v.scope !== 'BRANCH' || Boolean(v.branchId),
    { message: 'branchId UUID is required when scope is BRANCH' },
  );

export const ExportJobFilterSchema = z
  .object({
    dataset: z.enum(['SUBSCRIPTIONS', 'INVOICES', 'USAGE', 'AUDIT_LOGS']).optional(),
    scope: z.enum(['TENANT', 'BRANCH']).optional(),
    format: z.enum(['CSV', 'JSON', 'XLSX', 'ENCRYPTED_ZIP', 'CSV_ARCHIVE', 'SQL_DUMP']).optional(),
    status: z.enum(['QUEUED', 'PROCESSING', 'READY', 'CANCELLED', 'FAILED']).optional(),
    libraryId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

const ExportJobIdSchema = z.string().uuid();

export interface SuperadminActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

/**
 * superadmin-export-management.service implementation.
 */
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

  /**
   * @description Lists export jobs with validated filtering and pagination.
   */
  async list(
    actor: SuperadminActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ExportJobRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const parsedFilter = ExportJobFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.INVALID_FILTER',
        parsedFilter.error.message,
      );
    }
    return this.assertRepository().listAsync(parsedFilter.data);
  }

  /**
   * @description Returns aggregated export job metrics from PostgreSQL.
   */
  async getOverview(actor: SuperadminActorContext): Promise<ExportOverviewMetrics> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    return this.assertRepository().getOverviewAsync();
  }

  /**
   * @description Lists export jobs for the /jobs route.
   */
  async listJobs(
    actor: SuperadminActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ExportJobRecord[] }> {
    return this.list(actor, rawFilter);
  }

  /**
   * @description Lists active tenant libraries available for export scoping.
   */
  async listTenants(actor: SuperadminActorContext): Promise<{
    readonly total: number;
    readonly items: readonly ExportTenantLookupItem[];
  }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const items = await this.assertRepository().listTenantsAsync();
    return { total: items.length, items };
  }

  /**
   * @description Lists active branches available for export scoping, optionally filtered by libraryId.
   */
  async listBranches(
    actor: SuperadminActorContext,
    libraryId?: string,
  ): Promise<{
    readonly total: number;
    readonly items: readonly ExportBranchLookupItem[];
  }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    if (libraryId !== undefined && libraryId !== '') {
      const parsedLibraryId = ExportJobIdSchema.safeParse(libraryId);
      if (!parsedLibraryId.success) {
        throw new SuperadminExportManagementValidationException(
          'EXPORT.MANAGEMENT.INVALID_LIBRARY_ID',
          'libraryId must be a valid UUID.',
        );
      }
      const items = await this.assertRepository().listBranchesAsync(parsedLibraryId.data);
      return { total: items.length, items };
    }
    const items = await this.assertRepository().listBranchesAsync();
    return { total: items.length, items };
  }

  /**
   * @description Queues a new export job in PostgreSQL.
   */
  async requestExport(actor: SuperadminActorContext, rawInput: unknown): Promise<ExportJobRecord> {
    assertSuperadminActor(actor, 'superadmin.export.create', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const parsed = ExportJobRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminExportManagementValidationException(
        'EXPORT.MANAGEMENT.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    const scope = parsed.data.scope ?? (parsed.data.branchId ? 'BRANCH' : 'TENANT');
    const libraryId = parsed.data.libraryId ?? parsed.data.tenantId ?? null;
    const entities = parsed.data.entities ?? (parsed.data.dataset ? [parsed.data.dataset] : ['USAGE']);
    const dataset = parsed.data.dataset ?? (scope === 'BRANCH' ? 'USAGE' : 'AUDIT_LOGS');
    // Never mark READY without generated artifact, checksum, and storage confirmation (ISSUE-129).
    return this.assertRepository().saveAsync({
      id: randomUUID(),
      dataset,
      scope,
      format: parsed.data.format,
      status: 'QUEUED',
      libraryId,
      branchId: parsed.data.branchId ?? null,
      entities,
      requestedBy: actor.actorId,
      reason: parsed.data.reason ?? null,
    });
  }

  /**
   * @description Cancels a QUEUED or PROCESSING export job.
   */
  async cancelExport(actor: SuperadminActorContext, rawId: string): Promise<ExportJobRecord> {
    assertSuperadminActor(actor, 'superadmin.export.cancel', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const id = this.parseJobId(rawId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminExportManagementNotFoundException(
        'EXPORT.MANAGEMENT.NOT_FOUND',
        `Export job ${id} was not found.`,
      );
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

  /**
   * @description Returns verified artifact download metadata only when an export job is READY.
   */
  async downloadJob(
    actor: SuperadminActorContext,
    rawId: string,
  ): Promise<{
    readonly jobId: string;
    readonly status: string;
    readonly artifactRef: string;
    readonly sha256Checksum: string | null;
    readonly sizeBytes: number | null;
    readonly actorId: string;
  }> {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const id = this.parseJobId(rawId);
    const existing = await this.assertRepository().findByIdAsync(id);
    if (!existing) {
      throw new SuperadminExportManagementNotFoundException(
        'EXPORT.MANAGEMENT.NOT_FOUND',
        `Export job ${id} was not found.`,
      );
    }
    if (existing.status !== 'READY' || !existing.artifactRef) {
      throw new SuperadminExportManagementConflictException(
        'EXPORT.MANAGEMENT.ARTIFACT_NOT_READY',
        `Export job ${id} is in status ${existing.status} and has no verified artifact ready for download.`,
      );
    }
    return {
      jobId: existing.id,
      status: existing.status,
      artifactRef: existing.artifactRef,
      sha256Checksum: existing.sha256Checksum,
      sizeBytes: existing.sizeBytes,
      actorId: actor.actorId,
    };
  }
}
