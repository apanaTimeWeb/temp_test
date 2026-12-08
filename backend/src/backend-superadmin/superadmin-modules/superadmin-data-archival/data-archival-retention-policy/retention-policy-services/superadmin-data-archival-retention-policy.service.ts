// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

export const RetentionPolicySchema = z
  .object({
    archiveAfterDays: z.coerce.number().int().min(30).max(3650),
    purgeAfterDays: z.coerce.number().int().min(90).max(3650),
    legalHoldEnabled: z.boolean(),
  })
  .strict();

/**
 * superadmin-data-archival-retention-policy.service implementation.
 */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyService {
  private policy = { archiveAfterDays: 365, purgeAfterDays: 1095, legalHoldEnabled: false, updatedAt: '2026-06-01T00:00:00.000Z' };

  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.data_archival.view')) {
      throw new ForbiddenException('DATA_ARCHIVAL.FORBIDDEN');
    }
    return this.policy;
  }

  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.data_archival.manage')) {
      throw new ForbiddenException('DATA_ARCHIVAL.FORBIDDEN');
    }
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
