// RESPONSIBILITY: Application service for security-threats (security threats): orchestrates SuperadminSecurityThreatsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityThreatsCommandController | SuperadminSecurityThreatsQueryController -> SuperadminSecurityThreatsService -> SuperadminSecurityThreatsReadRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';

export const SuperadminSecurityThreatCreateSchema = z
  .object({
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    sourceIp: z.string().trim().min(3),
    description: z.string().trim().min(5).max(500),
  })
  .strict();

import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';
export type { SecurityThreatRecord };

/**
 * superadmin-security-threats.service implementation.
 */
@Injectable()
export class SuperadminSecurityThreatsService {
  private readonly repo: SuperadminSecurityThreatsReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityThreatsReadRepository) {
    this.repo = repository ?? new SuperadminSecurityThreatsReadRepository();
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.THREATS.FORBIDDEN');
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.threats.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes report operation.
   * @returns Promise resolving to the operation result.
   */
  async report(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.threats.create');
    const parsed = SuperadminSecurityThreatCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const threat: SecurityThreatRecord = {
      id: randomUUID(),
      ...parsed.data,
      status: 'OPEN',
      detectedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(threat);
  }
}
