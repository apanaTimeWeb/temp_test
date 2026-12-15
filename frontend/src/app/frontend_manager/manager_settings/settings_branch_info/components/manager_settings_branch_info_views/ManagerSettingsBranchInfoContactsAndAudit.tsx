'use client';

import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { ArrowUpRight, Calendar, Clock, History, LifeBuoy, Mail, Phone, PhoneCall, User } from 'lucide-react';

/** Branch contact channels and manager administration audit summary cards. */
export function ManagerSettingsBranchInfoContactsAndAudit({ branchData }: { branchData: ManagerSettingsBranchInfoDraft }) {
  return (
    <>
      <div className="mgr-branch-card-surface rounded-xl border p-4 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <PhoneCall size={15} className="text-info" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              Contact &amp; Support Channels
            </h3>
          </div>
          <span className="text-micro font-semibold text-success">Direct Lines</span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-info-bg border border-info-border gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-info-bg text-info flex items-center justify-center shrink-0">
                <Phone size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-micro text-text-secondary block">Branch Contact</span>
                <span className="font-mono font-bold text-text-primary text-xs truncate block">{branchData.phone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary-subtle border border-primary gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
                <Mail size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-micro text-text-secondary block">Branch Email</span>
                <span className="font-medium text-text-primary text-xs truncate block">{branchData.email}</span>
              </div>
            </div>
            <a
              href={`mailto:${branchData.email}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary-subtle hover:opacity-80 text-text-primary text-micro font-semibold motion-safe:transition-all shrink-0 cursor-pointer"
            >
              <span>Email</span>
              <ArrowUpRight size={11} />
            </a>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-danger-bg border border-danger-border gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-danger-bg text-danger flex items-center justify-center shrink-0">
                <PhoneCall size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-micro text-danger font-medium block">Helpline / Support</span>
                <span className="font-mono font-bold text-text-primary text-xs truncate block">{branchData.supportPhone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-success-bg border border-success-border gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-success-bg text-success flex items-center justify-center shrink-0">
                <LifeBuoy size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-micro text-success font-medium block">Support Desk</span>
                <span className="font-medium text-text-primary text-xs truncate block">{branchData.supportEmail}</span>
              </div>
            </div>
            <a
              href={`mailto:${branchData.supportEmail}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-success-bg hover:opacity-80 text-success text-micro font-semibold motion-safe:transition-all shrink-0 cursor-pointer"
            >
              <span>Ticket</span>
              <ArrowUpRight size={11} />
            </a>
          </div>
        </div>
      </div>

      <div className="mgr-branch-card-surface rounded-xl border p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <User size={15} className="text-warning" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              Administration &amp; Audit
            </h3>
          </div>
          <span className="text-micro font-mono text-success font-semibold">Authorized</span>
        </div>

        <div className="flex items-center gap-3 p-2.5 rounded-lg bg-card border border-border">
          <div className="w-9 h-9 rounded-full bg-warning-bg border border-warning-border text-warning flex items-center justify-center font-bold text-xs shrink-0">
            {branchData.managerName
              ? branchData.managerName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
              : 'M'}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <span className="text-xs font-bold text-text-primary block truncate">{branchData.managerName}</span>
            <span className="text-micro text-text-secondary block mt-0.5">Designated Branch Facility Manager</span>
          </div>
        </div>

        <div className="space-y-1.5 text-micro pt-1">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Calendar size={12} className="text-warning" />
              <span>Establishment Date:</span>
            </span>
            <span className="font-semibold text-text-primary">{branchData.establishmentDate || '15 Aug 2021'}</span>
          </div>

          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <History size={12} className="text-accent" />
              <span>Profile Created:</span>
            </span>
            <span className="font-semibold text-text-primary">{branchData.profileCreatedDate || '15 Jan 2023'}</span>
          </div>

          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Clock size={12} className="text-info" />
              <span>Last System Sync:</span>
            </span>
            <span className="font-semibold text-text-primary">{branchData.lastUpdatedDate || '25 Oct 2026'}</span>
          </div>
        </div>
      </div>
    </>
  );
}
