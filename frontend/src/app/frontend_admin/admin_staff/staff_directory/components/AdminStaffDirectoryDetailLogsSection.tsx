'use client';
// RESPONSIBILITY: Selected manager overview and live login history / activity sub-tabs.

import AdminStaffDirectoryAuditSection from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAuditSection';
import { AdminStaffDirectoryAvatar } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAvatar';
import { AdminStaffDirectoryResetPasswordDialog } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryResetPasswordDialog';
import type { AdminStaffDirectoryDetailLogsSectionProps } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { getAdminStaffDirectoryLastActiveLabel } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { Building2, Clock3, KeyRound, Mail, Phone, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export default function AdminStaffDirectoryDetailLogsSection({ model }: AdminStaffDirectoryDetailLogsSectionProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const [showResetDialog, setShowResetDialog] = useState(false);
  const manager = model.viewingManager;
  if (!manager) return null;

  return (
    <div className="space-y-4 mt-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => model.setManagerDetailTab('overview')}
          className={`admin-tab-button min-h-11 ${model.managerDetailTab === 'overview' ? 'admin-tab-button-active' : ''}`}
        >
          {t('OVERVIEW_TAB')}
        </button>
        <button
          type="button"
          onClick={() => model.setManagerDetailTab('history')}
          className={`admin-tab-button min-h-11 ${model.managerDetailTab === 'history' ? 'admin-tab-button-active' : ''}`}
        >
          {t('PROFILE_LOGIN_HISTORY')}
        </button>
        <button
          type="button"
          onClick={() => model.setManagerDetailTab('activity')}
          className={`admin-tab-button min-h-11 ${model.managerDetailTab === 'activity' ? 'admin-tab-button-active' : ''}`}
        >
          {t('PROFILE_ACTIVITY')}
        </button>
      </div>

      {model.managerDetailTab === 'history' && <AdminStaffDirectoryAuditSection tab="history" staffId={manager.id} />}
      {model.managerDetailTab === 'activity' && <AdminStaffDirectoryAuditSection tab="activity" staffId={manager.id} />}
      {model.managerDetailTab === 'overview' && (
        <section className="admin-card p-5">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <AdminStaffDirectoryAvatar name={manager.name} photoUrl={manager.photoUrl} sizeClass="h-14 w-14 text-base" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-text-primary">{manager.name}</h2>
                <p className="text-sm text-text-secondary">{t('PROFILE_TITLE', { id: manager.id })}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResetDialog(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover whitespace-nowrap"
              >
                <KeyRound size={14} />
                <span>{t('ACTION_RESET_PASSWORD')}</span>
              </button>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold border ${
                  manager.status === 'Active'
                    ? 'bg-success-bg text-success-text border-success-bg'
                    : manager.status === 'Suspended'
                      ? 'bg-warning-bg text-warning-text border-warning-bg'
                      : 'bg-danger-bg text-danger-text border-danger-bg'
                }`}
              >
                {({ Active: t('STATUS_ACTIVE'), Suspended: t('STATUS_SUSPENDED'), Deactivated: t('STATUS_DEACTIVATED') } as const)[manager.status]}
              </span>
            </div>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3"><UserRound size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_USERNAME')}</dt><dd>@{manager.username}</dd></div></div>
            {manager.role && <div className="flex items-start gap-3"><UserRound size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_ROLE')}</dt><dd className="font-medium text-text-primary">{manager.role}</dd></div></div>}
            <div className="flex items-start gap-3"><Building2 size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_BRANCH')}</dt><dd>{manager.branch}</dd></div></div>
            <div className="flex items-start gap-3"><Mail size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_EMAIL')}</dt><dd>{manager.email}</dd></div></div>
            <div className="flex items-start gap-3"><Phone size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_PHONE')}</dt><dd>{manager.phone}</dd></div></div>
            <div className="flex items-start gap-3"><Clock3 size={18} /><div><dt className="text-sm text-text-secondary">{t('PROFILE_LAST_ACTIVE')}</dt><dd>{getAdminStaffDirectoryLastActiveLabel(manager.lastActive, t)}</dd></div></div>
            {manager.staffCode && <div className="flex items-start gap-3"><UserRound size={18} aria-hidden="true" /><div><dt className="text-sm text-text-secondary">{t('PROFILE_STAFF_CODE')}</dt><dd className="font-mono text-text-primary">{manager.staffCode}</dd></div></div>}
            {manager.baseSalaryMinor && (
              <div className="flex items-start gap-3">
                <Building2 size={18} aria-hidden="true" />
                <div>
                  <dt className="text-sm text-text-secondary">{t('PROFILE_COMPENSATION')}</dt>
                  <dd className="font-mono text-text-primary">
                    {new Intl.NumberFormat('en-IN', { style: 'currency', currency: manager.currency ?? 'INR', maximumFractionDigits: 2 }).format(Number(manager.baseSalaryMinor) / 100)}
                  </dd>
                </div>
              </div>
            )}
            {manager.bankDetails && (manager.bankDetails.bankName || manager.bankDetails.accountNoMasked || manager.bankDetails.ifsc || manager.bankDetails.upiId) && (
              <div className="flex items-start gap-3"><Building2 size={18} aria-hidden="true" /><div><dt className="text-sm text-text-secondary">{t('PROFILE_BANK_DETAILS')}</dt><dd className="font-mono text-text-primary">{[manager.bankDetails.bankName, manager.bankDetails.accountNoMasked, manager.bankDetails.ifsc, manager.bankDetails.upiId ? `UPI: ${manager.bankDetails.upiId}` : null].filter(Boolean).join(' · ')}</dd></div></div>
            )}
          </dl>
        </section>
      )}

      <AdminStaffDirectoryResetPasswordDialog
        manager={showResetDialog ? manager : null}
        onClose={() => setShowResetDialog(false)}
        onSubmit={model.handleResetStaffPassword}
        isPending={model.isResettingPassword}
      />
    </div>
  );
}
