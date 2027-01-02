'use client';

import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { formatTime12h } from '@/lib/format_time_12h';
import { Check, Clock, Compass, Copy, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSettingsBranchInfoFacilityCardProps {
  branchData: ManagerSettingsBranchInfoDraft;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
}

/** Regional parameters, live schedule summary, and physical address panel (no fabricated shift times). */
export function ManagerSettingsBranchInfoFacilityCard({
  branchData,
  copiedKey,
  onCopy,
}: ManagerSettingsBranchInfoFacilityCardProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');

  return (
    <div className="lg:col-span-7 space-y-4">
      <div
        data-testid="manager_settings_branch_info-facility-card"
        className="mgr-branch-card-surface rounded-xl border p-4 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <Compass size={15} className="text-warning" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              {tUi('section_facility_capacity')}
            </h3>
          </div>
          <span className="text-xs font-mono text-text-secondary">{tUi('read_only_badge')}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-warning-bg border border-warning flex flex-col justify-between">
            <span className="text-xs text-warning-text font-medium">{tUi('branch_code')}</span>
            <div className="flex items-center justify-between mt-1 gap-2">
              <span className="font-mono font-bold text-warning-text truncate">{branchData.branchCode || '—'}</span>
              <button
                type="button"
                data-testid="manager_settings_branch_info-btn-copy-code-inner"
                onClick={() => onCopy(branchData.branchCode, tUi('branch_code'), 'inner_code')}
                className="min-h-11 min-w-11 -m-2 inline-flex items-center justify-center text-warning-text hover:opacity-80 cursor-pointer shrink-0"
                title={tUi('copy_code')}
                aria-label={tUi('copy_code')}
              >
                {copiedKey === 'inner_code' ? <Check size={14} className="text-success-text" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-primary-subtle border border-primary flex flex-col justify-between">
            <span className="text-xs text-primary-text font-medium">{tUi('library_type')}</span>
            <span className="font-bold text-primary-text mt-1">{branchData.libraryType || '—'}</span>
          </div>

          <div className="p-2.5 rounded-lg bg-info-bg border border-info flex flex-col justify-between">
            <span className="text-xs text-info-text font-medium">{tUi('timezone')}</span>
            <span className="font-semibold text-info-text mt-1">{branchData.timezone || '—'}</span>
          </div>

          <div className="p-2.5 rounded-lg bg-success-bg border border-success flex flex-col justify-between">
            <span className="text-xs text-success-text font-medium">{tUi('currency')}</span>
            <span className="font-bold font-mono text-success-text mt-1">{branchData.currency || '—'}</span>
          </div>
        </div>

        <div className="space-y-2 pt-1 border-t border-border">
          <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
            <Clock size={12} className="text-info" />
            <span>{tUi('working_hours')}</span>
          </span>
          <div className="p-3 rounded-lg bg-info-bg border border-info flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-text-primary">{branchData.workingHours || '—'}</span>
            <span className="text-info-text font-semibold">
              {tUi('total_shifts')}: {branchData.totalShifts === '' ? '—' : branchData.totalShifts}
            </span>
          </div>
          {Array.isArray(branchData.liveShifts) && branchData.liveShifts.length > 0 && (
            <div data-testid="manager_settings_branch_info-live-shifts" className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {branchData.liveShifts.map((shift) => (
                <div key={shift.id} className="p-2.5 rounded-lg bg-card border border-border flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-text-primary truncate">{shift.name}</span>
                  <span className="font-mono text-text-secondary shrink-0">{formatTime12h(shift.startTime)}–{formatTime12h(shift.endTime)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-3 rounded-lg bg-card border border-border space-y-1.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
              <MapPin size={12} className="text-warning" />
              <span>{tUi('address')}</span>
            </span>
            <button
              type="button"
              data-testid="manager_settings_branch_info-btn-copy-address"
              onClick={() => onCopy(branchData.address, tUi('address'), 'address_btn')}
              disabled={!branchData.address}
              className="min-h-11 px-2 text-xs text-warning hover:opacity-80 font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {copiedKey === 'address_btn' ? <Check size={12} className="text-success" /> : <Copy size={12} />}
              <span>{copiedKey === 'address_btn' ? tUi('copied') : tUi('copy')}</span>
            </button>
          </div>
          <p className="text-xs text-text-primary leading-relaxed">
            {branchData.address || '—'}
          </p>
        </div>
      </div>
    </div>
  );
}
