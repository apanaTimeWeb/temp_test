// RESPONSIBILITY: Application service for security-ip-firewall (security ip firewall): orchestrates SuperadminSecurityIpFirewallReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityIpFirewallCommandController | SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminSecurityIpFirewallReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.js';

export const SuperadminSecurityIpRuleSchema = z
  .object({
    cidr: z.string().trim().min(7).max(64),
    action: z.enum(['ALLOW', 'BLOCK']),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

import type { IpFirewallRuleRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';
export type { IpFirewallRuleRecord };

/**
 * superadmin-security-ip-firewall.service implementation.
 */
@Injectable()
export class SuperadminSecurityIpFirewallService {
  private readonly repo: SuperadminSecurityIpFirewallReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityIpFirewallReadRepository) {
    this.repo = repository ?? new SuperadminSecurityIpFirewallReadRepository();
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.IP_FIREWALL.FORBIDDEN');
  }

  /**
   * @description Executes listRules operation.
   * @returns Promise resolving to the operation result.
   */
  async listRules(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes addRule operation.
   * @returns Promise resolving to the operation result.
   */
  async addRule(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.manage');
    const parsed = SuperadminSecurityIpRuleSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const rule: IpFirewallRuleRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(rule);
  }
}
