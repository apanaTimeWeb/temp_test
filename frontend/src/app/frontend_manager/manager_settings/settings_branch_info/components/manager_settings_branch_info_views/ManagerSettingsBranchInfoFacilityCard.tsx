'use client';

import { DEFAULT_BRANCH_CURRENCY } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { Check, Clock, Compass, Copy, MapPin, Moon, Sun } from 'lucide-react';

interface ManagerSettingsBranchInfoFacilityCardProps {
  branchData: ManagerSettingsBranchInfoDraft;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
}

/** Regional parameters, shift breakdown, and physical address panel. */
export function ManagerSettingsBranchInfoFacilityCard({
  branchData,
  copiedKey,
  onCopy,
}: ManagerSettingsBranchInfoFacilityCardProps) {
  return (
    <div className="lg:col-span-7 space-y-4">
      <div className="mgr-branch-card-surface rounded-xl border p-4 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-border-default pb-2.5">
          <div className="flex items-center gap-2">
            <Compass size={15} className="text-warning" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              Facility &amp; Regional Parameters
            </h3>
          </div>
          <span className="text-micro font-mono text-text-muted">Read-Only</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-warning-bg border border-warning-border flex flex-col justify-between">
            <span className="text-micro text-warning font-medium">Branch Code</span>
            <div className="flex items-center justify-between mt-1">
              <span className="font-mono font-bold text-warning">{branchData.branchCode}</span>
              <button
                type="button"
                onClick={() => onCopy(branchData.branchCode, 'Code', 'inner_code')}
                className="text-warning hover:opacity-80 cursor-pointer p-0.5"
                title="Copy code"
              >
                {copiedKey === 'inner_code' ? <Check size={12} className="text-success" /> : <Copy size={12} />}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-accent-subtle border border-accent/20 flex flex-col justify-between">
            <span className="text-micro text-accent font-medium">Facility Classification</span>
            <span className="font-bold text-accent mt-1">{branchData.libraryType || 'Private Study Hub'}</span>
          </div>

          <div className="p-2.5 rounded-lg bg-info-bg border border-info-border flex flex-col justify-between">
            <span className="text-micro text-info font-medium">Time Zone (IST)</span>
            <span className="font-semibold text-info mt-1">{branchData.timezone || 'Asia/Kolkata (IST)'}</span>
          </div>

          <div className="p-2.5 rounded-lg bg-success-bg border border-success-border flex flex-col justify-between">
            <span className="text-micro text-success font-medium">Billing Currency</span>
            <span className="font-bold font-mono text-success mt-1">{branchData.currency || DEFAULT_BRANCH_CURRENCY}</span>
          </div>
        </div>

        <div className="space-y-2 pt-1 border-t border-border-default">
          <span className="text-micro font-bold text-text-secondary flex items-center gap-1.5">
            <Clock size={12} className="text-info" />
            <span>Operating Shift Slots</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-warning-bg border border-warning-border">
              <div className="flex items-center gap-1.5 text-micro font-bold text-warning uppercase tracking-wide">
                <Sun size={11} /> Morning Shift
              </div>
              <span className="font-bold text-text-primary block text-xs mt-1">06:00 AM – 02:00 PM</span>
              <span className="text-micro text-text-muted block mt-0.5">8h Duration</span>
            </div>

            <div className="p-2.5 rounded-lg bg-accent-subtle border border-accent/20">
              <div className="flex items-center gap-1.5 text-micro font-bold text-accent uppercase tracking-wide">
                <Moon size={11} /> Evening Shift
              </div>
              <span className="font-bold text-text-primary block text-xs mt-1">02:00 PM – 10:00 PM</span>
              <span className="text-micro text-text-muted block mt-0.5">8h Duration</span>
            </div>

            <div className="p-2.5 rounded-lg bg-info-bg border border-info-border">
              <div className="flex items-center gap-1.5 text-micro font-bold text-info uppercase tracking-wide">
                <Clock size={11} /> Full Day (24h)
              </div>
              <span className="font-bold text-text-primary block text-xs mt-1">Dedicated Desks</span>
              <span className="text-micro text-text-muted block mt-0.5">Reserved Seat</span>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-card border border-border-default space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-micro font-bold text-text-secondary flex items-center gap-1.5">
              <MapPin size={12} className="text-warning" />
              <span>Physical Address</span>
            </span>
            <button
              type="button"
              onClick={() => onCopy(branchData.address, 'Address', 'address_btn')}
              className="text-micro text-warning hover:opacity-80 font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'address_btn' ? <Check size={11} className="text-success" /> : <Copy size={11} />}
              <span>{copiedKey === 'address_btn' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-xs text-text-primary leading-relaxed font-sans">
            {branchData.address}
          </p>
        </div>
      </div>
    </div>
  );
}
