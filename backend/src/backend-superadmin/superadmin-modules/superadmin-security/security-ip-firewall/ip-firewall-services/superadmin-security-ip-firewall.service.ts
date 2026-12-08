// FLOW: Controller -> Service -> Repository
import { BadRequestException, Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const SuperadminSecurityIpRuleSchema = z
  .object({
    cidr: z.string().trim().min(7).max(64),
    action: z.enum(['ALLOW', 'BLOCK']),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

export interface IpFirewallRuleRecord {
  readonly id: string;
  readonly cidr: string;
  readonly action: 'ALLOW' | 'BLOCK';
  readonly reason: string;
  readonly createdAt: string;
}

/**
 * superadmin-security-ip-firewall.service implementation.
 */
@Injectable()
export class SuperadminSecurityIpFirewallService {
  private readonly rules = new Map<string, IpFirewallRuleRecord>();

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.IP_FIREWALL.FORBIDDEN');
  }

  listRules(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.view');
    return { total: this.rules.size, items: Array.from(this.rules.values()) };
  }

  addRule(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.manage');
    const parsed = SuperadminSecurityIpRuleSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const rule: IpFirewallRuleRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    this.rules.set(rule.id, rule);
    return rule;
  }
}
