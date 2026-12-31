// RESPONSIBILITY: Read repository for admin subscription summary and real tenant quota counts (Rule 7, 39A, 75).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileSubscriptionRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { getCoreLibraryStorageUsedBytes } from '@/core/storage/core-storage-quota.helper.js';
import { ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileSubscriptionDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';

interface SubscriptionRow {
  readonly status: string;
  readonly is_expired: boolean | null;
  readonly billing_cycle: string;
  readonly starts_at: Date | string | null;
  readonly expires_at: Date | string | null;
  readonly recurring_amount_minor: string | null;
  readonly currency: string | null;
  readonly auto_renewal: boolean | null;
  readonly plan_name: string | null;
  readonly branch_limit: number | null;
  readonly member_limit: number | null;
  readonly admin_limit: number | null;
  readonly staff_limit: number | null;
  readonly seat_limit: number | null;
  readonly locker_limit: number | null;
  readonly storage_limit_bytes: string | number | null;
  readonly sms_credits: number | null;
  readonly whatsapp_credits: number | null;
  readonly support_level: string | null;
  readonly api_access: boolean | null;
  readonly export_access: boolean | null;
  readonly advanced_reports: boolean | null;
  readonly backup_policy: string | null;
}

function buildQuotaMetric(used: number, rawLimit: number | null | undefined) {
  const limit = rawLimit === null || rawLimit === undefined ? null : Math.max(0, Math.trunc(Number(rawLimit)));
  const isUnlimited = limit === null;
  const isExceeded = !isUnlimited && used > limit;
  const overBy = isExceeded ? used - limit : 0;
  return {
    used,
    total: isUnlimited ? 0 : limit,
    limit,
    isUnlimited,
    isExceeded,
    overBy,
  };
}

function buildStorageQuotaMetric(rawLimitBytes: string | number | null | undefined, usedBytes: number) {
  const hasLimit = rawLimitBytes !== null && rawLimitBytes !== undefined && String(rawLimitBytes).trim() !== '';
  const parsed = hasLimit ? Number(rawLimitBytes) : Number.NaN;
  const limit = Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : null;
  const isExceeded = limit !== null && usedBytes > limit;
  return {
    used: usedBytes,
    total: limit ?? 0,
    limit,
    isUnlimited: limit === null,
    isExceeded,
    overBy: isExceeded && limit !== null ? usedBytes - limit : 0,
    isTracked: true,
  };
}

interface QuotaCountsRow {
  readonly used_branches?: number | string | null;
  readonly used_members?: number | string | null;
  readonly used_admins?: number | string | null;
  readonly used_seats?: number | string | null;
  readonly used_lockers?: number | string | null;
  readonly used_staff?: number | string | null;
  readonly used_messages?: number | string | null;
}

@Injectable()
export class AdminSettingsProfileSubscriptionRepository {
  constructor(private readonly readRepository: AdminSettingsProfileReadRepository) {}

  /**
   * [Scope: MASTER_DB/TENANT_DB read-only] Fetches active SaaS subscription summary and real tenant quota usage (no Math.max masking).
   */
  async findSubscriptionSummary(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileSubscriptionDomain> {
    const profile = await this.readRepository.findByLibraryId(manager, libraryId);
    const subRows = (await manager.query(
      `SELECT sub.status,
              (sub.expires_at IS NOT NULL AND sub.expires_at <= NOW()) AS is_expired,
              sub.billing_cycle, sub.starts_at, sub.expires_at,
              sub.recurring_amount_minor::text AS recurring_amount_minor,
              sub.currency, sub.auto_renewal,
              p.name AS plan_name, p.branch_limit, p.member_limit, p.admin_limit, p.staff_limit,
              p.seat_limit, p.locker_limit, p.storage_limit_bytes::text AS storage_limit_bytes,
              p.sms_credits, p.whatsapp_credits, p.support_level, p.api_access,
              p.export_access, p.advanced_reports, p.backup_policy
       FROM public.superadmin_saas_subscriptions sub
       LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
       WHERE sub.library_id = $1::uuid AND sub.deleted_at IS NULL
       ORDER BY
         CASE WHEN sub.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED') THEN 0 ELSE 1 END ASC,
         sub.updated_at DESC,
         sub.id DESC
       LIMIT 1`,
      [libraryId],
    )) as SubscriptionRow[];

    const sub = subRows[0];
    // Single SQL round-trip avoids overlapping queries on a single transactional pg.Client / EntityManager.
    const countRows = (await manager.query(
      `SELECT
         (SELECT COUNT(*)::int FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL) AS used_branches,
         (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'SUSPENDED', 'PENDING')) AS used_members,
         (SELECT COUNT(DISTINCT rua.user_id)::int
            FROM public.role_user_assignments rua
            INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
            INNER JOIN public.users u ON u.id = rua.user_id AND u.deleted_at IS NULL
           WHERE rua.library_id = $1::uuid
             AND rua.deleted_at IS NULL
             AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
             AND UPPER(r.name) IN ('ADMIN', 'LIBRARY_OWNER')
             AND UPPER(COALESCE(u.status, '')) = 'ACTIVE') AS used_admins,
         (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL) AS used_seats,
         (SELECT COUNT(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL) AS used_lockers,
         (SELECT COUNT(*)::int FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL) AS used_staff,
         (SELECT COUNT(*)::int FROM public.admin_whatsapp_logs WHERE library_id = $1::uuid AND deleted_at IS NULL AND UPPER(status::text) IN ('SENT', 'DELIVERED', 'READ') AND COALESCE(UPPER(dispatch_mode::text), '') <> 'MANUAL_FREE_WEB') AS used_messages`,
      [libraryId],
    )) as QuotaCountsRow[];
    const counts = countRows[0];
    const usedBranches = Number(counts?.used_branches ?? 0) || 0;
    const usedMembers = Number(counts?.used_members ?? 0) || 0;
    const usedAdmins = Number(counts?.used_admins ?? 0) || 0;
    const usedSeats = Number(counts?.used_seats ?? 0) || 0;
    const usedLockers = Number(counts?.used_lockers ?? 0) || 0;
    const usedStaff = Number(counts?.used_staff ?? 0) || 0;
    const usedMessages = Number(counts?.used_messages ?? 0) || 0;

    const expiresIso = sub?.expires_at ? (sub.expires_at instanceof Date ? sub.expires_at.toISOString() : String(sub.expires_at)) : null;
    const startsIso = sub?.starts_at ? (sub.starts_at instanceof Date ? sub.starts_at.toISOString() : String(sub.starts_at)) : null;
    const daysRemaining = expiresIso ? Math.max(0, Math.ceil((new Date(expiresIso).getTime() - Date.now()) / 86_400_000)) : 0;

    const features: string[] = ['Seat & Shift Matrix', 'Role-Based Access Control'];
    if (sub?.export_access !== false) features.push('Reports & CSV Export');
    if (sub?.advanced_reports) features.push('Advanced Analytics');
    if (sub?.api_access) features.push('Platform API Access');
    if (sub?.backup_policy) features.push(`${sub.backup_policy} Backups`);

    const hasMsgCredits = sub?.sms_credits !== null && sub?.sms_credits !== undefined
      || sub?.whatsapp_credits !== null && sub?.whatsapp_credits !== undefined;
    const msgQuotaTotal = hasMsgCredits
      ? (Number(sub?.sms_credits ?? 0) || 0) + (Number(sub?.whatsapp_credits ?? 0) || 0)
      : null;

    const usedStorageBytes = Number(await getCoreLibraryStorageUsedBytes(libraryId));
    return {
      planName: sub?.plan_name ?? (profile?.saasPlanId ? `Plan (${profile.saasPlanId.slice(0, 8)})` : 'Library Subscription'),
      provider: sub ? 'Managed Subscription' : '—',
      billingCycle: sub?.billing_cycle ?? 'MONTHLY',
      status: sub?.status ?? profile?.saasSubscriptionStatus ?? 'NONE',
      subscriptionExpired: Boolean(sub?.is_expired),
      hasSubscription: Boolean(sub),
      currency: (sub?.currency ?? profile?.currencyCode ?? ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY).trim(),
      recurringAmountMinor: sub?.recurring_amount_minor ?? null,
      startsAt: startsIso,
      expiresAt: expiresIso,
      daysRemaining,
      autoRenewal: Boolean(sub?.auto_renewal ?? false),
      licenseKey: profile?.licenseKey ?? null,
      supportLevel: sub?.support_level ?? 'STANDARD',
      features,
      quotas: {
        branches: buildQuotaMetric(usedBranches, sub?.branch_limit),
        members: buildQuotaMetric(usedMembers, sub?.member_limit),
        seats: buildQuotaMetric(usedSeats, sub?.seat_limit),
        lockers: buildQuotaMetric(usedLockers, sub?.locker_limit),
        messages: buildQuotaMetric(usedMessages, msgQuotaTotal),
        staff: buildQuotaMetric(usedStaff, sub?.staff_limit),
        admins: buildQuotaMetric(usedAdmins, sub?.admin_limit),
        storageBytes: buildStorageQuotaMetric(sub?.storage_limit_bytes, usedStorageBytes),
      },
    };
  }
}
