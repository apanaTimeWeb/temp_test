// RESPONSIBILITY: Application service for export-management (export management): orchestrates SuperadminExportManagementStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminExportManagementCommandController | SuperadminExportManagementQueryController -> SuperadminExportManagementService -> SuperadminExportManagementStoreRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminExportManagementStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-repositories/superadmin-export-management-store.repository.js';

export const ExportJobRequestSchema = z
  .object({
    dataset: z.enum(['SUBSCRIPTIONS', 'INVOICES', 'USAGE', 'AUDIT_LOGS']),
    format: z.enum(['CSV', 'JSON', 'XLSX']),
  })
  .strict();

/**
 * superadmin-export-management.service implementation.
 */
@Injectable()
export class SuperadminExportManagementService {
  constructor(
    @Optional()
    private readonly repository: SuperadminExportManagementStoreRepository = new SuperadminExportManagementStoreRepository(),
  ) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.export.view', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const items = this.repository.list();
    return { total: items.length, items };
  }

  /**
   * @description Executes requestExport operation.
   * @returns Operation result.
   */
  requestExport(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.export.create', 'EXPORT.MANAGEMENT.FORBIDDEN');
    const parsed = ExportJobRequestSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    // Never mark READY without generated artifact, checksum, and storage confirmation (ISSUE-129).
    const job = { id: randomUUID(), ...parsed.data, status: 'QUEUED' };
    this.repository.save(job);
    return job;
  }
}
