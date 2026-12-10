// RESPONSIBILITY: Read repository for TENANT_DB admin_security_policies & admin_security_fraud_alerts (Rule 7, 39A).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityReadRepository -> PostgreSQL (admin_security_policies, admin_security_fraud_alerts)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsSecurityMapper,
  type AdminSecurityFraudAlertDbRow,
  type AdminSecurityPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

@Injectable()
export class AdminSettingsSecurityReadRepository {
  constructor(private readonly mapper: AdminSettingsSecurityMapper) {}

  /**
   * [Scope: TENANT_DB] Fetches tenant security policy.
   */
  async findPolicyByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsSecurityPolicyDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, mfa_required, session_timeout_minutes,
              max_failed_attempts, ip_allowlist, updated_at
       FROM public.admin_security_policies
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSecurityPolicyDbRow[];

    return rows[0] ? this.mapper.toPolicyDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Lists recent fraud & audit alerts for tenant.
   */
  async listFraudAlerts(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminSettingsSecurityFraudAlertDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                  severity, entity_type, action_title, target_entity, old_value, new_value,
                  manager_name, manager_role, justification_notes, ip_address, created_at
           FROM public.admin_security_fraud_alerts
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`
        : `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                  severity, entity_type, action_title, target_entity, old_value, new_value,
                  manager_name, manager_role, justification_notes, ip_address, created_at
           FROM public.admin_security_fraud_alerts
           WHERE library_id = $1::uuid AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as AdminSecurityFraudAlertDbRow[];

    return rows.map((r) => this.mapper.toFraudAlertDomain(r));
  }
}
