// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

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
  private readonly exportsList: Array<{ id: string; dataset: string; format: string; status: string }> = [];

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.export.view')) {
      throw new ForbiddenException('EXPORT.MANAGEMENT.FORBIDDEN');
    }
    return { total: this.exportsList.length, items: this.exportsList };
  }

  requestExport(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.export.create')) {
      throw new ForbiddenException('EXPORT.MANAGEMENT.FORBIDDEN');
    }
    const parsed = ExportJobRequestSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const job = { id: randomUUID(), ...parsed.data, status: 'READY' };
    this.exportsList.unshift(job);
    return job;
  }
}
