// RESPONSIBILITY: Application service for security-ip-firewall: orchestrates SuperadminSecurityIpFirewallReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityIpFirewallCommandController | SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> SuperadminSecurityIpFirewallReadRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-constants.js';
import {
  ListIpFirewallRulesQuerySchema,
  SuperadminSecurityIpRuleSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-dto/superadmin-security-ip-firewall.dto.js';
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
export { ListIpFirewallRulesQuerySchema, SuperadminSecurityIpRuleSchema };

export interface IpFirewallActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface IpFirewallListResult {
  readonly total: number;
  readonly items: IpFirewallRuleRecord[];
  readonly meta: IpFirewallPaginationMeta;
  readonly counts: IpFirewallCounts;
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

const { ERROR_CODES, PERMISSIONS, MAX_RULE_ID_LENGTH } = SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS;

@Injectable()
export class SuperadminSecurityIpFirewallService {
  constructor(
    @Optional()
    private readonly repo: IpFirewallRepositoryPort = new SuperadminSecurityIpFirewallReadRepository(),
  ) {}

  private assertAuth(actor: IpFirewallActorContext, perm: string): void {
    assertSuperadminActor(actor, perm, ERROR_CODES.FORBIDDEN);
  }

  private toAuditMeta(actor: IpFirewallActorContext): IpFirewallAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /** Lists persisted IP firewall rules with filtering and pagination. */
  async listRules(
    actor: IpFirewallActorContext,
    rawQuery: Record<string, unknown> = {},
  ): Promise<IpFirewallListResult> {
    this.assertAuth(actor, PERMISSIONS.VIEW);
    const parsed = ListIpFirewallRulesQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityIpFirewallValidationException(
        ERROR_CODES.INVALID_QUERY,
        'Invalid IP firewall query parameters.',
        'errors.invalidQuery',
      );
    }
    const { format: _format, ...repoQuery } = parsed.data;
    const result = await this.repo.findPageAsync(repoQuery);
    return { total: result.meta.total, items: result.items, meta: result.meta, counts: result.counts };
  }

  /** Validates and persists a new IP firewall rule. */
  async addRule(actor: IpFirewallActorContext, rawInput: unknown): Promise<IpFirewallRuleRecord> {
    this.assertAuth(actor, PERMISSIONS.MANAGE);
    const parsed = SuperadminSecurityIpRuleSchema.safeParse(rawInput);
    if (!parsed.success) {
      const safeDetail = parsed.error.issues[0]?.message ?? 'Invalid IP firewall rule payload.';
      throw new SuperadminSecurityIpFirewallValidationException(
        ERROR_CODES.VALIDATION_FAILED,
        safeDetail,
        'errors.validationFailed',
      );
    }
    const rule: IpFirewallRuleRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(rule, this.toAuditMeta(actor));
  }

  /** Soft-deletes a persisted IP firewall rule by id. */
  async removeRule(actor: IpFirewallActorContext, id: string): Promise<{ deleted: true; id: string }> {
    this.assertAuth(actor, PERMISSIONS.MANAGE);
    const normalizedId = typeof id === 'string' ? id.trim() : '';
    if (!normalizedId || normalizedId.length > MAX_RULE_ID_LENGTH) {
      throw new SuperadminSecurityIpFirewallValidationException(
        ERROR_CODES.INVALID_RULE_ID,
        `Rule id must be a non-empty string up to ${MAX_RULE_ID_LENGTH} characters.`,
        'errors.invalidRuleId',
      );
    }
    return this.repo.deleteByIdAsync(normalizedId, this.toAuditMeta(actor));
  }
}
