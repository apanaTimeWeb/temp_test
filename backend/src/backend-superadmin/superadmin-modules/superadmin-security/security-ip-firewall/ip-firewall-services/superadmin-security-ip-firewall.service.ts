// RESPONSIBILITY: Application service for security-ip-firewall: orchestrates SuperadminSecurityIpFirewallReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityIpFirewallCommandController | SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminSecurityIpFirewallValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import { SuperadminSecurityIpFirewallReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.js';

import type {
  IpFirewallAuditMeta,
  IpFirewallCounts,
  IpFirewallPageQuery,
  IpFirewallPaginationMeta,
  IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

export type { IpFirewallRuleRecord };

export interface IpFirewallActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface IpFirewallRepositoryPort {
  findPageAsync(query: IpFirewallPageQuery): Promise<{
    items: IpFirewallRuleRecord[];
    meta: IpFirewallPaginationMeta;
    counts: IpFirewallCounts;
  }>;
  saveAsync(record: IpFirewallRuleRecord, auditMeta: IpFirewallAuditMeta): Promise<IpFirewallRuleRecord>;
  deleteByIdAsync(id: string, auditMeta: IpFirewallAuditMeta): Promise<{ deleted: true; id: string }>;
}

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

export const ListIpFirewallRulesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.enum(['ALL', 'ALLOW', 'BLOCK']).default('ALL'),
  search: z.string().trim().max(128).optional(),
});

export const SuperadminSecurityIpRuleSchema = z
  .object({
    cidr: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .refine(isValidCidrOrIp, { message: 'cidr must be a valid IPv4/IPv6 address or CIDR block.' }),
    action: z.enum(['ALLOW', 'BLOCK']),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

@Injectable()
export class SuperadminSecurityIpFirewallService {
  constructor(
    @Optional()
    private readonly repo: IpFirewallRepositoryPort = new SuperadminSecurityIpFirewallReadRepository(),
  ) {}

  private assertAuth(actor: IpFirewallActorContext, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.IP_FIREWALL.FORBIDDEN');
  }

  private toAuditMeta(actor: IpFirewallActorContext): IpFirewallAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /**
   * @description Lists persisted IP firewall rules with filtering and pagination.
   */
  async listRules(actor: IpFirewallActorContext, rawQuery: Record<string, unknown> = {}) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.view');
    const parsed = ListIpFirewallRulesQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityIpFirewallValidationException(
        'SECURITY.IP_FIREWALL.INVALID_QUERY',
        'Invalid IP firewall query parameters.',
      );
    }
    const result = await this.repo.findPageAsync(parsed.data);
    return {
      total: result.meta.total,
      items: result.items,
      meta: result.meta,
      counts: result.counts,
    };
  }

  /**
   * @description Validates and persists a new IP firewall rule.
   */
  async addRule(actor: IpFirewallActorContext, rawInput: unknown) {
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
    return this.repo.saveAsync(rule, this.toAuditMeta(actor));
  }

  /**
   * @description Soft-deletes a persisted IP firewall rule by id.
   */
  async removeRule(actor: IpFirewallActorContext, id: string) {
    this.assertAuth(actor, 'superadmin.security.ip_firewall.manage');
    const normalizedId = typeof id === 'string' ? id.trim() : '';
    if (!normalizedId || normalizedId.length > 128) {
      throw new SuperadminSecurityIpFirewallValidationException(
        'SECURITY.IP_FIREWALL.INVALID_RULE_ID',
        'Rule id must be a non-empty string up to 128 characters.',
      );
    }
    return this.repo.deleteByIdAsync(normalizedId, this.toAuditMeta(actor));
  }
}
