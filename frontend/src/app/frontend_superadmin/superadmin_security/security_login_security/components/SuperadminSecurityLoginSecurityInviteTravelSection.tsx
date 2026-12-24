// RESPONSIBILITY: Extracted Admin Invitation Expiry & Suspicious Travel Detection controls to keep PolicyPanels <=300 lines.
// FLOW: SuperadminSecurityLoginSecurityPolicyPanels -> SuperadminSecurityLoginSecurityInviteTravelSection

'use client';

import { Globe2, Mail } from 'lucide-react';
import type { UseFormRegister, UseFormSetValue } from 'react-hook-form';
import type { SuperadminSecurityLoginRules } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';

interface InviteTravelSectionProps {
  loginRegister: UseFormRegister<SuperadminSecurityLoginRules>;
  inviteExpiryHours: number;
  setPolicyValue: UseFormSetValue<SuperadminSecurityLoginRules>;
}

export default function SuperadminSecurityLoginSecurityInviteTravelSection({
  loginRegister,
  inviteExpiryHours,
  setPolicyValue,
}: InviteTravelSectionProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="p-4 border border-border bg-surface rounded-2xl shadow-card space-y-2">
        <div className="flex items-center gap-2">
          <Mail size={16} className="text-primary-text" aria-hidden="true" />
          <h4 className="text-xs sm:text-sm font-bold text-text-primary">Admin Invitation Link Expiry</h4>
        </div>
        <p className="text-xs text-text-secondary">
          Invitation links sent to new Library Admins or staff automatically expire to prevent email snooping.
        </p>
        <div className="flex items-center gap-2 pt-1">
          {([24, 48, 72] as const).map((hours) => (
            <button
              key={hours}
              type="button"
              aria-pressed={inviteExpiryHours === hours}
              onClick={() => setPolicyValue('inviteExpiryHours', hours, { shouldDirty: true, shouldValidate: true })}
              className={`min-h-11 flex-1 py-1.5 text-xs font-bold rounded-xl border motion-safe:transition-all cursor-pointer ${
                inviteExpiryHours === hours
                  ? 'border-border-focus bg-primary-subtle text-primary-text shadow-sm'
                  : 'border-border bg-card text-text-secondary hover:text-text-primary'
              }`}
            >
              {hours} Hours
            </button>
          ))}
        </div>
      </div>
      <div className="p-4 border border-border bg-surface rounded-2xl shadow-card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Globe2 size={16} className="shrink-0 text-info-text" aria-hidden="true" />
            <h4 className="text-xs sm:text-sm font-bold text-text-primary">Suspicious Login &amp; Travel Detection</h4>
          </div>
          <label className="sa-toggle cursor-pointer shrink-0">
            <input
              type="checkbox"
              aria-label="Suspicious Login & Travel Detection"
              {...loginRegister('suspiciousTravelAlert')}
            />
            <span className="sa-slider"></span>
          </label>
        </div>
        <p className="text-xs text-text-secondary">
          Analyzes geo-velocity (impossible travel), unrecognized ASN networks, and new device fingerprints. Suspicious sessions trigger immediate step-up auth and email notification.
        </p>
      </div>
    </div>
  );
}
