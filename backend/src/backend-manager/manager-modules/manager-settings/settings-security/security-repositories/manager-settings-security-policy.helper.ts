// RESPONSIBILITY: Parameterized upsert/update helper for org-wide admin_security_policies (Rule 75).
// FLOW: ManagerSettingsSecurityRepository.updateSecurityPolicy -> upsertSecurityPolicyRecord -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractSecurityReturningRows } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';

export interface SecurityPolicyUpsertResult {
  readonly policyId: string | null;
  readonly prevMfa: boolean | null;
  readonly prevTimeout: number | null;
}

export async function upsertSecurityPolicyRecord(
  manager: EntityManager,
  libraryId: string,
  dto: UpdateManagerSecurityPolicyDto,
): Promise<SecurityPolicyUpsertResult> {
  if (dto.mfaRequired === undefined && dto.sessionTimeoutMinutes === undefined) {
    return { policyId: null, prevMfa: null, prevTimeout: null };
  }
  const existing = (await manager.query(
    `SELECT id, mfa_required, session_timeout_minutes FROM public.admin_security_policies WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1 FOR UPDATE`,
    [libraryId],
  )) as Array<{ id: string; mfa_required: boolean; session_timeout_minutes: number }>;
  if (existing[0]) {
    await manager.query(
      `UPDATE public.admin_security_policies
          SET mfa_required = COALESCE($3, mfa_required), session_timeout_minutes = COALESCE($4, session_timeout_minutes),
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, existing[0].id, dto.mfaRequired ?? null, dto.sessionTimeoutMinutes ?? null],
    );
    return {
      policyId: existing[0].id,
      prevMfa: existing[0].mfa_required,
      prevTimeout: existing[0].session_timeout_minutes,
    };
  }
  const candidateId = randomUUID();
  const upserted = extractSecurityReturningRows<{ id: string }>(await manager.query(
    `INSERT INTO public.admin_security_policies (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, revision)
     VALUES ($1::uuid, $2::uuid, COALESCE($3::boolean, false), COALESCE($4::int, 60), 5, '[]'::jsonb, 0)
     ON CONFLICT (library_id) WHERE deleted_at IS NULL DO UPDATE SET
       mfa_required = COALESCE($3::boolean, admin_security_policies.mfa_required),
       session_timeout_minutes = COALESCE($4::int, admin_security_policies.session_timeout_minutes),
       revision = admin_security_policies.revision + 1, updated_at = NOW()
     RETURNING id::text AS id`,
    [candidateId, libraryId, dto.mfaRequired ?? null, dto.sessionTimeoutMinutes ?? null],
  ));
  return { policyId: upserted[0]?.id ?? candidateId, prevMfa: null, prevTimeout: null };
}
