'use client';

import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { formatBranchInfoDate } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { Building, Calendar, Check, CheckCircle2, Copy, Hash, ShieldCheck, Wifi } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';

interface ManagerSettingsBranchInfoHeroProps {
  branchData: ManagerSettingsBranchInfoDraft;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
  onOpenWifiModal: () => void;
}

/** Hero facility badge banner displaying live branch identity, status, code, and Wi-Fi standee shortcut. */
export function ManagerSettingsBranchInfoHero({
  branchData,
  copiedKey,
  onCopy,
  onOpenWifiModal,
}: ManagerSettingsBranchInfoHeroProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');
  const locale = useLocale();
  const rawStatus = (branchData.status || '').trim().toUpperCase();
  const isActive = rawStatus === 'ACTIVE';
  const statusBadgeClass = !rawStatus
    ? 'bg-surface text-text-secondary border-border'
    : isActive
      ? 'bg-success-bg text-success-text border-success'
      : 'bg-warning-bg text-warning-text border-warning';

  return (
    <div
      data-testid="manager_settings_branch_info-hero"
      className="mgr-branch-hero-surface rounded-xl border p-4 sm:p-5 shadow-lg relative overflow-hidden"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3.5 min-w-0">
          {branchData.libraryLogo ? (
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-warning overflow-hidden shrink-0 bg-card flex items-center justify-center shadow-md">
              <Image
                src={branchData.libraryLogo}
                alt={branchData.branchName || tUi('branch_information')}
                fill
                unoptimized
                sizes="56px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-warning-bg border border-warning text-warning-text flex items-center justify-center shrink-0 shadow-md">
              <Building size={24} />
            </div>
          )}

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-text-primary tracking-tight truncate">
                {branchData.branchName || '—'}
              </h2>
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClass}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-success' : 'bg-warning'}`} />
                {rawStatus || '—'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                data-testid="manager_settings_branch_info-btn-copy-code-hero"
                onClick={() => onCopy(branchData.branchCode, tUi('branch_code'), 'hero_code')}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-warning-bg hover:opacity-80 text-warning-text font-mono font-semibold border border-warning motion-safe:transition-colors cursor-pointer"
                title={tUi('copy_code')}
              >
                <Hash size={12} className="text-warning-text" />
                <span>{branchData.branchCode || '—'}</span>
                {copiedKey === 'hero_code' ? (
                  <Check size={12} className="text-success-text ml-0.5" />
                ) : (
                  <Copy size={12} className="text-warning-text ml-0.5" />
                )}
              </button>

              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary-subtle text-primary-text font-medium border border-primary">
                <CheckCircle2 size={12} className="text-primary-text" />
                {branchData.libraryType || '—'}
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface text-text-secondary font-medium border border-border">
                <Calendar size={12} className="text-text-secondary" />
                {tUi('est_prefix', { date: formatBranchInfoDate(branchData.establishmentDate, locale) })}
              </span>

              <button
                type="button"
                data-testid="manager_settings_branch_info-hero-btn-wifi"
                onClick={onOpenWifiModal}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-info-bg hover:opacity-80 text-info-text font-medium border border-info motion-safe:transition-all cursor-pointer"
                title={tUi('open_wifi_standee_title')}
              >
                <Wifi size={12} className="text-info-text" />
                <span>{tUi('wifi_standee_qr')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-card border border-border text-xs shrink-0 self-start md:self-auto">
          <ShieldCheck size={16} className="text-success shrink-0" />
          <div className="leading-tight">
            <span className="text-text-primary font-semibold block">{tUi('central_master_record')}</span>
            <span className="text-text-secondary text-xs block">{tUi('governed_by_superadmin')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
