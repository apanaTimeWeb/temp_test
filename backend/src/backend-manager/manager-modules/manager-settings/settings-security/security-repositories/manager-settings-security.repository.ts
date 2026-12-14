// RESPONSIBILITY: Parameterized SQL repository for manager security overview (admin_security_policies + admin_security_fraud_alerts).
// FLOW: ManagerSettingsSecurityService -> ManagerSettingsSecurityRepository -> PostgreSQL (admin_security_policies, admin_security_fraud_alerts)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSecurityAlertDomain,
  ManagerSecurityPolicyDomain,
  ManagerSettingsSecurityOverviewDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';

/**
 * [Scope: TENANT_DB] manager-settings-security.repository implementation.
 */
@Injectable()
export class ManagerSettingsSecurityRepository {
  async getSecurityOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    const policyRows = (await manager.query(
      `SELECT
        mfa_required AS "mfaRequired",
        session_timeout_minutes AS "sessionTimeoutMinutes",
        max_failed_attempts AS "maxFailedAttempts",
        ip_allowlist AS "ipAllowlist"
       FROM public.admin_security_policies
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
      [libraryId],
    )) as ManagerSecurityPolicyDomain[];

    const policy: ManagerSecurityPolicyDomain = policyRows[0] ?? {
      mfaRequired: false,
      sessionTimeoutMinutes: 60,
      maxFailedAttempts: 5,
      ipAllowlist: [],
    };

    const alertParams: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) alertParams.push(branchId);

    const recentAlerts = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", severity, entity_type AS "entityType",
        action_title AS "actionTitle", target_entity AS "targetEntity",
        manager_name AS "managerName", ip_address AS "ipAddress",
        created_at::text AS "createdAt"
       FROM public.admin_security_fraud_alerts
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      ORDER BY created_at DESC
      LIMIT 20`,
      alertParams,
    )) as ManagerSecurityAlertDomain[];

    return { policy, recentAlerts };
  }

  async updateSecurityPolicy(
    manager: EntityManager,
    libraryId: string,
    dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    const existing = (await manager.query(
      `SELECT id FROM public.admin_security_policies WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [libraryId],
    )) as Array<{ id: string }>;

    if (existing[0]) {
      await manager.query(
        `UPDATE public.admin_security_policies
            SET mfa_required = COALESCE($3, mfa_required),
                session_timeout_minutes = COALESCE($4, session_timeout_minutes),
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, existing[0].id, dto.mfaRequired ?? null, dto.sessionTimeoutMinutes ?? null],
      );
    } else {
      await manager.query(
        `INSERT INTO public.admin_security_policies (
          id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist
        ) VALUES ($1::uuid, $2::uuid, $3, $4, 5, '[]'::jsonb)`,
        [randomUUID(), libraryId, dto.mfaRequired ?? false, dto.sessionTimeoutMinutes ?? 60],
      );
    }

    return this.getSecurityOverview(manager, libraryId);
  }

  async lockUserForPasswordUpdate(
    manager: EntityManager,
    userId: string,
  ): Promise<{ id: string; password_hash: string | null } | undefined> {
    const rows = (await manager.query(
      `SELECT id::text AS id, password_hash
         FROM public.users
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1
        FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; password_hash: string | null }>;
    return rows[0];
  }

  async updateUserPassword(
    manager: EntityManager,
    userId: string,
    newHash: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE public.users
          SET password_hash = $1,
              is_temporary_password = false,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $2::uuid AND deleted_at IS NULL`,
      [newHash, userId],
    );
  }
}
