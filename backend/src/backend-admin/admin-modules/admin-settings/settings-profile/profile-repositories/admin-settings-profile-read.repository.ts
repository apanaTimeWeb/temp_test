// RESPONSIBILITY: Read repository for TENANT_DB admin_profile_settings (Rule 7, 39A).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileReadRepository -> PostgreSQL (admin_profile_settings)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsProfileMapper,
  type AdminProfileLoginHistoryDbRow,
  type AdminProfileSessionDbRow,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsProfileDomain,
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSubscriptionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';

@Injectable()
export class AdminSettingsProfileReadRepository {
  constructor(private readonly mapper: AdminSettingsProfileMapper) {}

  /**
   * [Scope: TENANT_DB] Fetches active profile settings for the given gym/tenant.
   */
  async findByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, library_name, initials, contact_email, contact_phone,
              business_timezone, currency_code, logo_url, bio,
              license_key, saas_subscription_status, saas_plan_id::text AS saas_plan_id,
              saas_subscription_id::text AS saas_subscription_id,
              platform_config_default_id::text AS platform_config_default_id, updated_at
       FROM public.admin_profile_settings
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSettingsProfileDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: MASTER_DB] Reads fallback library metadata when admin_profile_settings is not yet initialized.
   */
  async findLibraryFallback(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ id: string; name?: string | null; contact_email?: string | null; contact_phone?: string | null } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, contact_email, contact_phone
       FROM public.superadmin_libraries
       WHERE id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    ).catch(() => [])) as Array<{ id: string; name?: string | null; contact_email?: string | null; contact_phone?: string | null }>;
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Locks and fetches authenticated user credentials for password change.
   */
  async findUserForPasswordChange(
    manager: EntityManager,
    userId: string,
  ): Promise<{ id: string; email: string; password_hash: string | null } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, email, password_hash
       FROM public.users
       WHERE id = $1::uuid AND deleted_at IS NULL
       FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; email: string; password_hash: string | null }>;
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Lists active device sessions for the authenticated admin user.
   */
  async listUserSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId?: string,
  ): Promise<AdminSettingsProfileSessionDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at, started_at
       FROM public.user_sessions
       WHERE user_id = $1::uuid
         AND deleted_at IS NULL
         AND revoked_at IS NULL
         AND LOWER(status) = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY last_seen_at DESC
       LIMIT 25`,
      [userId],
    )) as AdminProfileSessionDbRow[];
    return rows.map((r) => this.mapper.toSessionDomain(r, currentSessionId));
  }

  /**
   * [Scope: MASTER_DB] Lists recent authentication attempts for the authenticated admin user.
   */
  async listUserLoginHistory(manager: EntityManager, userId: string): Promise<AdminSettingsProfileLoginHistoryDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, occurred_at, ip_address::text AS ip_address, device, browser, status, failure_reason
       FROM public.user_login_attempts
       WHERE user_id = $1::uuid
       ORDER BY occurred_at DESC
       LIMIT 50`,
      [userId],
    )) as AdminProfileLoginHistoryDbRow[];
    return rows.map((r) => this.mapper.toLoginHistoryDomain(r));
  }

  private async safeCount(manager: EntityManager, sql: string, params: unknown[]): Promise<number> {
    try {
      const rows = (await manager.query(sql, params)) as Array<{ total: number | string }>;
      return Number(rows[0]?.total ?? 0) || 0;
    } catch {
      return 0;
    }
  }

  async findSubscriptionSummary(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileSubscriptionDomain> {
    const profile = await this.findByLibraryId(manager, libraryId);
    const subRows = (await manager
      .query(
        `SELECT sub.status, sub.billing_cycle, sub.starts_at, sub.expires_at, sub.recurring_amount_minor::text AS recurring_amount_minor,
                sub.currency, sub.auto_renewal,
                p.name AS plan_name, p.branch_limit, p.member_limit, p.staff_limit, p.sms_credits, p.whatsapp_credits,
                p.support_level, p.api_access, p.export_access, p.advanced_reports, p.backup_policy
         FROM public.superadmin_saas_subscriptions sub
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id
         WHERE sub.library_id = $1::uuid AND sub.deleted_at IS NULL
         ORDER BY sub.starts_at DESC
         LIMIT 1`,
        [libraryId],
      )
      .catch(() => [])) as Array<{
      status: string;
      billing_cycle: string;
      starts_at: Date | string | null;
      expires_at: Date | string | null;
      recurring_amount_minor: string | null;
      currency: string | null;
      auto_renewal: boolean | null;
      plan_name: string | null;
      branch_limit: number | null;
      member_limit: number | null;
      staff_limit: number | null;
      sms_credits: number | null;
      whatsapp_credits: number | null;
      support_level: string | null;
      api_access: boolean | null;
      export_access: boolean | null;
      advanced_reports: boolean | null;
      backup_policy: string | null;
    }>;

    const sub = subRows[0];
    const [usedBranches, usedSeats, usedStaff, usedMessages] = await Promise.all([
      this.safeCount(manager, `SELECT COUNT(*)::int AS total FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]),
      this.safeCount(manager, `SELECT COUNT(*)::int AS total FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]),
      this.safeCount(manager, `SELECT COUNT(*)::int AS total FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]),
      this.safeCount(manager, `SELECT COUNT(*)::int AS total FROM public.admin_whatsapp_logs WHERE library_id = $1::uuid`, [libraryId]),
    ]);

    const expiresIso = sub?.expires_at ? (sub.expires_at instanceof Date ? sub.expires_at.toISOString() : String(sub.expires_at)) : null;
    const startsIso = sub?.starts_at ? (sub.starts_at instanceof Date ? sub.starts_at.toISOString() : String(sub.starts_at)) : null;
    const daysRemaining = expiresIso ? Math.max(0, Math.ceil((new Date(expiresIso).getTime() - Date.now()) / 86_400_000)) : 0;

    const features: string[] = ['Seat & Shift Matrix', 'Role-Based Access Control'];
    if (sub?.export_access !== false) features.push('Reports & CSV Export');
    if (sub?.advanced_reports) features.push('Advanced Analytics');
    if (sub?.api_access) features.push('Platform API Access');
    if (sub?.backup_policy) features.push(`${sub.backup_policy} Backups`);

    const msgQuotaTotal = (Number(sub?.sms_credits ?? 0) || 0) + (Number(sub?.whatsapp_credits ?? 0) || 0);

    return {
      planName: sub?.plan_name ?? (profile?.saasPlanId ? `Plan (${profile.saasPlanId.slice(0, 8)})` : 'Library Subscription'),
      provider: 'Smart Library Cloud Platform',
      billingCycle: sub?.billing_cycle ?? 'MONTHLY',
      status: sub?.status ?? profile?.saasSubscriptionStatus ?? 'ACTIVE',
      currency: (sub?.currency ?? profile?.currencyCode ?? 'INR').trim(),
      recurringAmountMinor: sub?.recurring_amount_minor ?? null,
      startsAt: startsIso,
      expiresAt: expiresIso,
      daysRemaining,
      autoRenewal: Boolean(sub?.auto_renewal ?? true),
      licenseKey: profile?.licenseKey ?? null,
      supportLevel: sub?.support_level ?? 'STANDARD',
      features,
      quotas: {
        branches: { used: usedBranches, total: Math.max(usedBranches, Number(sub?.branch_limit ?? 0) || usedBranches) },
        seats: { used: usedSeats, total: Math.max(usedSeats, Number(sub?.member_limit ?? 0) || usedSeats) },
        messages: { used: usedMessages, total: Math.max(usedMessages, msgQuotaTotal) },
        staff: { used: usedStaff, total: Math.max(usedStaff, Number(sub?.staff_limit ?? 0) || usedStaff) },
      },
    };
  }
}
