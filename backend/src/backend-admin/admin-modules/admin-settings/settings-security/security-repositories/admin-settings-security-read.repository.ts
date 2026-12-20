// RESPONSIBILITY: Read repository for TENANT_DB security policies, fraud alerts, and audit events (Rule 7, 39A, 75).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { AdminSettingsSecurityEventMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-event.mapper.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type {
  AdminSecurityAuditEventDbRow,
  AdminSecurityFraudAlertDbRow,
  AdminSecurityPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

const POLICY_SELECT = `id::text AS id, library_id::text AS library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, updated_at`;

const EVENT_CATEGORY_CLAUSES: Readonly<Record<string, string>> = {
  password: ` AND a.operation ILIKE '%PASSWORD%'`,
  '2fa': ` AND (a.operation ILIKE '%MFA%' OR a.operation ILIKE '%2FA%' OR a.operation ILIKE '%TWO_FACTOR%' OR a.operation ILIKE '%POLICY%')`,
  session: ` AND (a.operation ILIKE '%SESSION%' OR a.operation ILIKE '%LOGIN%' OR a.operation ILIKE '%LOGOUT%' OR a.operation ILIKE '%REVOKE%')`,
  account: ` AND a.operation NOT ILIKE '%PASSWORD%' AND a.operation NOT ILIKE '%MFA%' AND a.operation NOT ILIKE '%2FA%' AND a.operation NOT ILIKE '%TWO_FACTOR%' AND a.operation NOT ILIKE '%POLICY%' AND a.operation NOT ILIKE '%SESSION%' AND a.operation NOT ILIKE '%LOGIN%' AND a.operation NOT ILIKE '%LOGOUT%' AND a.operation NOT ILIKE '%REVOKE%'`,
};

@Injectable()
export class AdminSettingsSecurityReadRepository {
  constructor(
    private readonly mapper: AdminSettingsSecurityMapper,
    private readonly eventMapper: AdminSettingsSecurityEventMapper,
  ) {}

  /** [Scope: TENANT_DB] Fetches active tenant security policy. */
  async findPolicyByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsSecurityPolicyDomain | null> {
    const rows = (await manager.query(
      `SELECT ${POLICY_SELECT}
       FROM public.admin_security_policies
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSecurityPolicyDbRow[];
    return rows[0] ? this.mapper.toPolicyDomain(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Locks and fetches active tenant security policy inside a write transaction. */
  async findPolicyForUpdate(manager: EntityManager, libraryId: string): Promise<AdminSettingsSecurityPolicyDomain | null> {
    const rows = (await manager.query(
      `SELECT ${POLICY_SELECT}
       FROM public.admin_security_policies
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       FOR UPDATE`,
      [libraryId],
    )) as AdminSecurityPolicyDbRow[];
    return rows[0] ? this.mapper.toPolicyDomain(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Lists recent fraud & audit alerts for tenant with deterministic ordering. */
  async listFraudAlerts(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityFraudAlertDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND fa.branch_id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_security_fraud_alerts fa
       WHERE fa.library_id = $1::uuid${branchClause} AND fa.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT fa.id::text AS id, fa.library_id::text AS library_id, fa.branch_id::text AS branch_id,
              b.name AS branch_name, fa.severity::text AS severity, fa.entity_type, fa.action_title, fa.target_entity,
              fa.old_value, fa.new_value, fa.manager_name, fa.manager_role, fa.justification_notes,
              fa.ip_address, fa.created_at
       FROM public.admin_security_fraud_alerts fa
       LEFT JOIN public.branches b ON b.id = fa.branch_id AND b.library_id = fa.library_id AND b.deleted_at IS NULL
       WHERE fa.library_id = $1::uuid${branchClause} AND fa.deleted_at IS NULL
       ORDER BY fa.created_at DESC, fa.id DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminSecurityFraudAlertDbRow[];

    return { items: rows.map((r) => this.mapper.toFraudAlertDomain(r)), total };
  }

  /** [Scope: MASTER_DB] Lists immutable security audit events for the tenant library with category parity. */
  async listSecurityEvents(
    manager: EntityManager,
    libraryId: string,
    category?: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityEventDomain[]; total: number }> {
    const categoryClause = category ? (EVENT_CATEGORY_CLAUSES[category] ?? '') : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.audit_logs a
       WHERE a.library_id = $1::uuid${categoryClause}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT a.id::text AS id, a.operation, a.outcome, u.display_name AS actor_name, u.email AS actor_email,
              a.resource_type, a.resource_id, a.reason, a.ip_address::text AS ip_address, a.occurred_at
       FROM public.audit_logs a
       LEFT JOIN public.users u ON u.id = a.actor_id
       WHERE a.library_id = $1::uuid${categoryClause}
       ORDER BY a.occurred_at DESC, a.id DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityAuditEventDbRow[];

    return { items: rows.map((r) => this.eventMapper.toSecurityEventDomain(r)), total };
  }
}
