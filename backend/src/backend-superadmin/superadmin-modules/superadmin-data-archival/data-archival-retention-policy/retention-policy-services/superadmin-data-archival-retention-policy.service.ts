// RESPONSIBILITY: Application service for data-archival-retention-policy (data archival retention policy): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminDataArchivalRetentionPolicyCommandController | SuperadminDataArchivalRetentionPolicyQueryController -> SuperadminDataArchivalRetentionPolicyService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

  /**
   * @description Executes getPolicy operation.
   * @returns Operation result.
   */
  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    return this.policy;
  }

  /**
   * @description Executes updatePolicy operation.
   * @returns Operation result.
   */
  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }

  /**
   * @description Executes unarchiveRecord operation.
   * @returns Operation result.
   */
  unarchiveRecord(actor: { actorId: string; roleId: string; permissions: readonly string[] }, recordId: string) {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = recordId.trim();
    if (!cleanId) throw new BadRequestException('ARCHIVAL.RECORD_ID.REQUIRED');
    return { recordId: cleanId, status: 'QUEUED_UNARCHIVE', actorId: actor.actorId };
  }

  /**
   * @description Executes legalHoldRecord operation.
   * @returns Operation result.
   */
  legalHoldRecord(actor: { actorId: string; roleId: string; permissions: readonly string[] }, recordId: string) {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = recordId.trim();
    if (!cleanId) throw new BadRequestException('ARCHIVAL.RECORD_ID.REQUIRED');
    return { recordId: cleanId, legalHold: true, actorId: actor.actorId };
  }
}
