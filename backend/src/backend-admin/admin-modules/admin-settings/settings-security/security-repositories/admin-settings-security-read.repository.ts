// RESPONSIBILITY: Read repository for TENANT_DB admin_security_policies & admin_security_fraud_alerts (Rule 7, 39A).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityReadRepository -> PostgreSQL (admin_security_policies, admin_security_fraud_alerts)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsSecurityMapper,
  type AdminSecurityAuditEventDbRow,
  type AdminSecurityFailedLoginDbRow,
  type AdminSecurityFraudAlertDbRow,
  type AdminSecurityManagedUserDbRow,
  type AdminSecurityPolicyDbRow,
  type AdminSecuritySessionDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
  AdminSettingsSecuritySessionDomain,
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
   * [Scope: TENANT_DB] Lists recent fraud & audit alerts for tenant with bounded pagination.
   */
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
              b.name AS branch_name, fa.severity, fa.entity_type, fa.action_title, fa.target_entity,
              fa.old_value, fa.new_value, fa.manager_name, fa.manager_role, fa.justification_notes,
              fa.ip_address, fa.created_at
       FROM public.admin_security_fraud_alerts fa
       LEFT JOIN public.branches b ON b.id = fa.branch_id AND b.deleted_at IS NULL
       WHERE fa.library_id = $1::uuid${branchClause} AND fa.deleted_at IS NULL
       ORDER BY fa.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminSecurityFraudAlertDbRow[];

    return { items: rows.map((r) => this.mapper.toFraudAlertDomain(r)), total };
  }

  /**
   * [Scope: MASTER_DB] Lists active user sessions associated with the tenant library.
   */
  async listActiveSessions(
    manager: EntityManager,
    libraryId: string,
    currentSessionId?: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecuritySessionDomain[]; total: number }> {
    const scopeWhere = `s.deleted_at IS NULL
      AND s.revoked_at IS NULL
      AND LOWER(s.status) = 'active'
      AND (s.expires_at IS NULL OR s.expires_at > NOW())
      AND EXISTS (
        SELECT 1 FROM public.role_user_assignments rua
        WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT s.id::text AS id, u.id::text AS user_id, u.display_name AS user_name, u.email AS user_email,
              COALESCE(
                (SELECT r.name
                 FROM public.role_user_assignments rua2
                 INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                 WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                 ORDER BY rua2.created_at DESC
                 LIMIT 1),
                'Staff'
              ) AS user_role,
              s.device, s.browser, s.location, s.ip_address::text AS ip_address, s.last_seen_at, s.started_at
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}
       ORDER BY s.last_seen_at DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecuritySessionDbRow[];

    return { items: rows.map((r) => this.mapper.toSessionDomain(r, currentSessionId)), total };
  }

  /**
   * [Scope: MASTER_DB] Lists recent failed login attempts for users assigned to the tenant library.
   */
  async listFailedLogins(
    manager: EntityManager,
    libraryId: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityFailedLoginDomain[]; total: number }> {
    const scopeWhere = `LOWER(la.status) <> 'success'
      AND EXISTS (
        SELECT 1 FROM public.role_user_assignments rua
        WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.user_login_attempts la
       INNER JOIN public.users u ON u.id = la.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT la.id::text AS id, la.user_id::text AS user_id,
              COALESCE(NULLIF(u.email, ''), u.display_name) AS account,
              la.ip_address::text AS ip_address, la.device, la.browser, la.failure_reason, la.occurred_at
       FROM public.user_login_attempts la
       INNER JOIN public.users u ON u.id = la.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}
       ORDER BY la.occurred_at DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityFailedLoginDbRow[];

    return { items: rows.map((r) => this.mapper.toFailedLoginDomain(r)), total };
  }

  /**
   * [Scope: MASTER_DB] Lists managed user accounts scoped to the tenant library for lock/unlock controls.
   */
  async listManagedUsers(
    manager: EntityManager,
    libraryId: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityManagedUserDomain[]; total: number }> {
    const scopeWhere = `u.deleted_at IS NULL
      AND EXISTS (
        SELECT 1 FROM public.role_user_assignments rua
        WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.users u WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT u.id::text AS id, u.display_name, u.email, u.status, u.locked_at, u.lock_reason,
              COALESCE(
                (SELECT r.name
                 FROM public.role_user_assignments rua2
                 INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                 WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                 ORDER BY rua2.created_at DESC
                 LIMIT 1),
                'Staff'
              ) AS user_role
       FROM public.users u
       WHERE ${scopeWhere}
       ORDER BY CASE WHEN UPPER(u.status) = 'LOCKED' OR u.locked_at IS NOT NULL THEN 0 ELSE 1 END,
                u.display_name ASC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityManagedUserDbRow[];

    return { items: rows.map((r) => this.mapper.toManagedUserDomain(r)), total };
  }

  /**
   * [Scope: MASTER_DB] Lists immutable security audit events for the tenant library.
   */
  async listSecurityEvents(
    manager: EntityManager,
    libraryId: string,
    category?: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityEventDomain[]; total: number }> {
    let categoryClause = '';
    if (category === 'password') {
      categoryClause = ` AND a.operation ILIKE '%PASSWORD%'`;
    } else if (category === '2fa') {
      categoryClause = ` AND (a.operation ILIKE '%MFA%' OR a.operation ILIKE '%2FA%' OR a.operation ILIKE '%TWO_FACTOR%' OR a.operation ILIKE '%POLICY%')`;
    } else if (category === 'session') {
      categoryClause = ` AND (a.operation ILIKE '%SESSION%' OR a.operation ILIKE '%LOGIN%' OR a.operation ILIKE '%LOGOUT%' OR a.operation ILIKE '%REVOKE%')`;
    } else if (category === 'account') {
      categoryClause = ` AND a.operation NOT ILIKE '%PASSWORD%' AND a.operation NOT ILIKE '%MFA%' AND a.operation NOT ILIKE '%2FA%' AND a.operation NOT ILIKE '%SESSION%' AND a.operation NOT ILIKE '%LOGIN%'`;
    }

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
       ORDER BY a.occurred_at DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityAuditEventDbRow[];

    return { items: rows.map((r) => this.mapper.toSecurityEventDomain(r)), total };
  }
}
