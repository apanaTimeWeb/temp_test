// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const SuperadminSecurityThreatCreateSchema = z
  .object({
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    sourceIp: z.string().trim().min(3),
    description: z.string().trim().min(5).max(500),
  })
  .strict();

export interface SecurityThreatRecord {
  readonly id: string;
  readonly severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  readonly sourceIp: string;
  readonly description: string;
  readonly status: 'OPEN' | 'MITIGATED';
  readonly detectedAt: string;
}

/**
 * superadmin-security-threats.service implementation.
 */
@Injectable()
export class SuperadminSecurityThreatsService {
  private readonly threats = new Map<string, SecurityThreatRecord>();

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('SECURITY.THREATS.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.threats.view');
    return { total: this.threats.size, items: Array.from(this.threats.values()) };
  }

  report(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.threats.create');
    const parsed = SuperadminSecurityThreatCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const threat: SecurityThreatRecord = {
      id: randomUUID(),
      ...parsed.data,
      status: 'OPEN',
      detectedAt: new Date().toISOString(),
    };
    this.threats.set(threat.id, threat);
    return threat;
  }
}
