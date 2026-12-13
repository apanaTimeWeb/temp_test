'use client';

import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { Building, Calendar, Check, CheckCircle2, Copy, Hash, ShieldCheck, Wifi } from 'lucide-react';
import Image from 'next/image';

interface ManagerSettingsBranchInfoHeroProps {
  branchData: ManagerSettingsBranchInfoDraft;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
  onOpenWifiModal: () => void;
}

/** Hero facility badge banner displaying branch identity, code, establishment date, and Wi-Fi standee shortcut. */
export function ManagerSettingsBranchInfoHero({
  branchData,
  copiedKey,
  onCopy,
  onOpenWifiModal,
}: ManagerSettingsBranchInfoHeroProps) {
  return (
    <div className="mgr-branch-hero-surface rounded-xl border p-4 sm:p-5 shadow-lg relative overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3.5">
          {branchData.libraryLogo ? (
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-warning-border overflow-hidden shrink-0 bg-card flex items-center justify-center shadow-md">
              <Image
                src={branchData.libraryLogo}
                alt={branchData.branchName}
                fill
                unoptimized
                sizes="56px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-warning-bg border border-warning-border text-warning flex items-center justify-center shrink-0 shadow-md">
              <Building size={24} />
            </div>
          )}

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
                {branchData.branchName}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-micro font-semibold bg-success-bg text-success border border-success-border">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Active Branch
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-micro">
              <button
                type="button"
                onClick={() => onCopy(branchData.branchCode, 'Branch Code', 'hero_code')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-bg hover:opacity-80 text-warning font-mono font-semibold border border-warning-border motion-safe:transition-colors cursor-pointer group"
                title="Click to copy code"
              >
                <Hash size={11} className="text-warning" />
                <span>{branchData.branchCode}</span>
                {copiedKey === 'hero_code' ? (
                  <Check size={11} className="text-success ml-0.5" />
                ) : (
                  <Copy size={10} className="text-warning ml-0.5" />
                )}
              </button>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-subtle text-accent font-medium border border-accent/25">
                <CheckCircle2 size={11} className="text-accent" />
                {branchData.libraryType || 'Private Study Hub'}
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface text-text-secondary font-medium border border-border-default">
                <Calendar size={11} className="text-text-muted" />
                Est. {branchData.establishmentDate || '2021'}
              </span>

              <button
                type="button"
                onClick={onOpenWifiModal}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-info-bg hover:opacity-80 text-info font-medium border border-info-border motion-safe:transition-all cursor-pointer"
                title="Open Student Wi-Fi Front Desk Standee"
              >
                <Wifi size={11} className="text-info" />
                <span>Wi-Fi Standee QR</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-card border border-border-default text-micro shrink-0 self-start md:self-auto">
          <ShieldCheck size={16} className="text-success shrink-0" />
          <div className="leading-tight">
            <span className="text-text-primary font-semibold block">Central Master Record</span>
            <span className="text-text-muted text-micro block">Governed by SuperAdmin</span>
          </div>
        </div>
      </div>
    </div>
  );
}
