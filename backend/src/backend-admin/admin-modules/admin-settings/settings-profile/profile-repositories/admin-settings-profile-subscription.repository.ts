// RESPONSIBILITY: Read repository for admin subscription summary and real tenant quota counts (Rule 7, 39A, 75).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileSubscriptionRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileSubscriptionDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';

interface SubscriptionRow {
  readonly status: string;
  readonly billing_cycle: string;
  readonly starts_at: Date | string | null;
  readonly expires_at: Date | string | null;
  readonly recurring_amount_minor: string | null;
  readonly currency: string | null;
  readonly auto_renewal: boolean | null;
  readonly plan_name: string | null;
  readonly branch_limit: number | null;
  readonly member_limit: number | null;
  readonly staff_limit: number | null;
  readonly sms_credits: number | null;
  readonly whatsapp_credits: number | null;
  readonly support_level: string | null;
  readonly api_access: boolean | null;
  readonly export_access: boolean | null;
  readonly advanced_reports: boolean | null;
  readonly backup_policy: string | null;
}

@Injectable()
export class AdminSettingsProfileSubscriptionRepository {
  constructor(private readonly readRepository: AdminSettingsProfileReadRepository) {}

  private async countRows(manager: EntityManager, sql: string, params: unknown[]): Promise<number> {
    const rows = (await manager.query(sql, params)) as Array<{ total: number | string }>;
    return Number(rows[0]?.total ?? 0) || 0;
  }

  /**
   * [Scope: MASTER_DB/TENANT_DB read-only] Fetches active SaaS subscription summary and real tenant quota usage.
   */
  async findSubscriptionSummary(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileSubscriptionDomain> {
    const profile = await this.readRepository.findByLibraryId(manager, libraryId);
    const subRows = (await manager.query(
      `SELECT sub.status, sub.billing_cycle, sub.starts_at, sub.expires_at,
              sub.recurring_amount_minor::text AS recurring_amount_minor,
              sub.currency, sub.auto_renewal,
              p.name AS plan_name, p.branch_limit, p.member_limit, p.staff_limit,
              p.sms_credits, p.whatsapp_credits, p.support_level, p.api_access,
              p.export_access, p.advanced_reports, p.backup_policy
       FROM public.superadmin_saas_subscriptions sub
       LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id
       WHERE sub.library_id = $1::uuid AND sub.deleted_at IS NULL
       ORDER BY sub.starts_at DESC, sub.id DESC
       LIMIT 1`,
      [libraryId],
    )) as SubscriptionRow[];

    const sub = subRows[0];
    const usedBranches = await this.countRows(manager, `SELECT COUNT(*)::int AS total FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]);
    const usedSeats = await this.countRows(manager, `SELECT COUNT(*)::int AS total FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]);
    const usedStaff = await this.countRows(manager, `SELECT COUNT(*)::int AS total FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]);
    const usedMessages = await this.countRows(manager, `SELECT COUNT(*)::int AS total FROM public.admin_whatsapp_logs WHERE library_id = $1::uuid`, [libraryId]);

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
      currency: (sub?.currency ?? profile?.currencyCode ?? ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY).trim(),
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
