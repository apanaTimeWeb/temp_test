// RESPONSIBILITY: Write repository for TENANT_DB admin_security_policies (Rule 7, 99).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityWriteRepository -> PostgreSQL (admin_security_policies)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSettingsSecurityMapper,
  type AdminSecurityPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsSecurityPolicyDomain } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

@Injectable()
export class AdminSettingsSecurityWriteRepository {
  constructor(private readonly mapper: AdminSettingsSecurityMapper) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant security policy.
   */
  async upsertPolicy(
    manager: EntityManager,
    input: {
      libraryId: string;
      mfaRequired: boolean;
      sessionTimeoutMinutes: number;
      maxFailedAttempts: number;
      ipAllowlist: string[];
    },
  ): Promise<AdminSettingsSecurityPolicyDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_security_policies
        (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::jsonb, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         mfa_required = EXCLUDED.mfa_required,
         session_timeout_minutes = EXCLUDED.session_timeout_minutes,
         max_failed_attempts = EXCLUDED.max_failed_attempts,
         ip_allowlist = EXCLUDED.ip_allowlist,
         revision = admin_security_policies.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, mfa_required, session_timeout_minutes,
                 max_failed_attempts, ip_allowlist, updated_at`,
      [
        randomUUID(),
        input.libraryId,
        input.mfaRequired,
        input.sessionTimeoutMinutes,
        input.maxFailedAttempts,
        JSON.stringify(input.ipAllowlist),
      ],
    )) as AdminSecurityPolicyDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('SECURITY_POLICY_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toPolicyDomain(rows[0]);
  }
}
