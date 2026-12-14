// RESPONSIBILITY: Application service for security-threats: orchestrates SuperadminSecurityThreatsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityThreatsCommandController | SuperadminSecurityThreatsQueryController -> SuperadminSecurityThreatsService -> SuperadminSecurityThreatsReadRepository

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminSecurityThreatsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';

import type { SecurityThreatRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';
export type { SecurityThreatRecord };

export const SuperadminSecurityThreatCreateSchema = z
  .object({
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    sourceIp: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .refine((value) => isIP(value) !== 0, { message: 'sourceIp must be a valid IPv4 or IPv6 address.' }),
    description: z.string().trim().min(5).max(500),
  })
  .strict();

/**
 * superadmin-security-threats.service implementation.
 */
@Injectable()
export class SuperadminSecurityThreatsService {
  private readonly repo: SuperadminSecurityThreatsReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityThreatsReadRepository) {
    this.repo = repository ?? new SuperadminSecurityThreatsReadRepository();
  }

  /**
   * @description Seeds security threat records strictly for offline unit test harnesses.
   */
  seed(items: readonly SecurityThreatRecord[]): void {
    this.repo.seed(items);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.THREATS.FORBIDDEN');
  }

  /**
   * @description Lists security threat records.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.threats.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Validates and persists a security threat report.
   */
  async report(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.threats.create');
    const parsed = SuperadminSecurityThreatCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const threat: SecurityThreatRecord = {
      id: randomUUID(),
      ...parsed.data,
      status: 'OPEN',
      detectedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(threat);
  }
}
