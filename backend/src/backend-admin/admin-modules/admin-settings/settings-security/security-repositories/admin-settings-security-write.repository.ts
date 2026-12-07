// RESPONSIBILITY: Write repository for TENANT_DB admin_security_policies (Rule 7, 99).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsSecurityPolicyDomain } from '../security-domain/admin-settings-security.domain.ts';
import {
  AdminSettingsSecurityMapper,
  type AdminSecurityPolicyDbRow,
} from '../security-mappers/admin-settings-security.mapper.ts';

@Injectable()
export class AdminSettingsSecurityWriteRepository {
  constructor(private readonly mapper: AdminSettingsSecurityMapper) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant security policy.
   */
  async upsertPolicy(
    manager: EntityManager,
    input: {
      gymId: string;
      twoFactorRequired: boolean;
      sessionTimeoutMinutes: number;
      ipWhitelistEnabled: boolean;
      blockedIps: string[];
    },
  ): Promise<AdminSettingsSecurityPolicyDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_security_policies
        (id, gym_id, two_factor_required, session_timeout_minutes, ip_whitelist_enabled, blocked_ips, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::jsonb, 0)
       ON CONFLICT (gym_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         two_factor_required = EXCLUDED.two_factor_required,
         session_timeout_minutes = EXCLUDED.session_timeout_minutes,
         ip_whitelist_enabled = EXCLUDED.ip_whitelist_enabled,
         blocked_ips = EXCLUDED.blocked_ips,
         revision = admin_security_policies.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, gym_id::text AS gym_id, two_factor_required, session_timeout_minutes,
                 ip_whitelist_enabled, blocked_ips, updated_at`,
      [
        randomUUID(),
        input.gymId,
        input.twoFactorRequired,
        input.sessionTimeoutMinutes,
        input.ipWhitelistEnabled,
        JSON.stringify(input.blockedIps),
      ],
    )) as AdminSecurityPolicyDbRow[];

    if (!rows[0]) {
      throw new Error('SECURITY_POLICY_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toPolicyDomain(rows[0]);
  }
}
