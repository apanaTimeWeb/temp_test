'use client';
// RESPONSIBILITY: Owns the selected manager overview and its demo-only history/activity panels.

import type { AdminStaffDirectoryDetailLogsSectionProps } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { getAdminStaffDirectoryLastActiveLabel } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { Building2,Clock3,Mail,Phone,UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';


/** Combines the selected-manager overview and its related detail panels under the same lifecycle. */
export default function AdminStaffDirectoryDetailLogsSection({ model }: AdminStaffDirectoryDetailLogsSectionProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const manager = model.viewingManager;
  if (!manager) return null;
  return <>
    <section className="admin-card mt-4 p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{manager.name}</h2>
          <p className="text-sm text-text-secondary">{t('PROFILE_TITLE', { id: manager.id })}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold border ${manager.status === 'Active'
            ? 'bg-success-bg text-success-text border-success-bg'
            : manager.status === 'Suspended'
              ? 'bg-warning-bg text-warning-text border-warning-bg'
              : 'bg-danger-bg text-danger-text border-danger-bg'
          }`}>
          {({ Active: t('STATUS_ACTIVE'), Suspended: t('STATUS_SUSPENDED'), Deactivated: t('STATUS_DEACTIVATED') } as const)[manager.status]}
        </span>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3"><UserRound size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_USERNAME')}</dt><dd>@{manager.username}</dd></div></div>
        {manager.role && <div className="flex items-start gap-3"><UserRound size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_ROLE')}</dt><dd className="font-medium text-text-primary">{manager.role}</dd></div></div>}
        <div className="flex items-start gap-3"><Building2 size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_BRANCH')}</dt><dd>{manager.branch}</dd></div></div>
        <div className="flex items-start gap-3"><Mail size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_EMAIL')}</dt><dd>{manager.email}</dd></div></div>
        <div className="flex items-start gap-3"><Phone size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_PHONE')}</dt><dd>{manager.phone}</dd></div></div>
        <div className="flex items-start gap-3"><Clock3 size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_LAST_ACTIVE')}</dt><dd>{getAdminStaffDirectoryLastActiveLabel(manager.lastActive, t)}</dd></div></div>
      </dl>
    </section>
  </>;
}
