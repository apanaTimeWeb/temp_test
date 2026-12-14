// RESPONSIBILITY: Application service for security-ip-firewall: orchestrates SuperadminSecurityIpFirewallReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityIpFirewallCommandController | SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminSecurityIpFirewallValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import { SuperadminSecurityIpFirewallReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.js';

import type { IpFirewallRuleRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';
export type { IpFirewallRuleRecord };

function isValidCidrOrIp(value: string): boolean {
  const [address, prefixRaw, ...extra] = value.split('/');
  if (extra.length > 0) return false;
  const ipVersion = isIP(address);
  if (ipVersion === 0) return false;
  if (prefixRaw === undefined) return true;
  if (!/^\d+$/.test(prefixRaw)) return false;
  const prefix = Number(prefixRaw);
  return ipVersion === 4 ? prefix >= 0 && prefix <= 32 : prefix >= 0 && prefix <= 128;
}

export const SuperadminSecurityIpRuleSchema = z
  .object({
    cidr: z
      .string()
      .trim()
      .min(7)
      .max(64)
      .refine(isValidCidrOrIp, { message: 'cidr must be a valid IPv4/IPv6 address or CIDR block.' }),
    action: z.enum(['ALLOW', 'BLOCK']),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

/**
 * superadmin-security-ip-firewall.service implementation.
 */
@Injectable()
export class SuperadminSecurityIpFirewallService {
  private readonly repo: SuperadminSecurityIpFirewallReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityIpFirewallReadRepository) {
    this.repo = repository ?? new SuperadminSecurityIpFirewallReadRepository();
  }

  /**
   * @description Seeds IP firewall rules strictly for offline unit test harnesses.
   */
  seed(items: readonly IpFirewallRuleRecord[]): void {
    this.repo.seed(items);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.IP_FIREWALL.FORBIDDEN');
  }

  /**
   * @description Lists persisted IP firewall rules.
   */
  async listRules(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Validates and persists a new IP firewall rule.
   */
  async addRule(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.manage');
    const parsed = SuperadminSecurityIpRuleSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityIpFirewallValidationException(
        'SECURITY.IP_FIREWALL.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const rule: IpFirewallRuleRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(rule);
  }

  /**
   * @description Soft-deletes a persisted IP firewall rule by id.
   */
  async removeRule(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.manage');
    return this.repo.deleteByIdAsync(id);
  }
}
