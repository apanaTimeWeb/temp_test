'use client';

import React from 'react';
import { Key, ShieldCheck, X } from 'lucide-react';
import { SUPERADMIN_SUPPORT_ACCESS_DURATIONS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';

interface SuperadminSupportTicketsGrantAccessModalProps {
  showGrantAccessModal: boolean;
  setShowGrantAccessModal: (val: boolean) => void;
  accessDuration: number;
  setAccessDuration: (val: number) => void;
  accessScope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation';
  setAccessScope: (val: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation') => void;
  accessJustification: string;
  setAccessJustification: (val: string) => void;
  onGrantAccessSubmit: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

export default function SuperadminSupportTicketsGrantAccessModal({
  showGrantAccessModal,
  setShowGrantAccessModal,
  accessDuration,
  setAccessDuration,
  accessScope,
  setAccessScope,
  accessJustification,
  setAccessJustification,
  onGrantAccessSubmit,
  t,
}: SuperadminSupportTicketsGrantAccessModalProps) {
  if (!showGrantAccessModal) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowGrantAccessModal(false);
      }}
    >
      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 max-w-lg w-full space-y-4 shadow-card text-text-primary my-auto motion-safe:animate-in zoom-in-95 motion-safe:duration-150 ease-out" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text">
              <Key size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Authorize Time-Limited Support Access</h3>
              <p className="text-xs text-text-secondary">Zero-Trust elevated delegation for member record troubleshooting</p>
            </div>
          </div>
          <button type="button" onClick={() => setShowGrantAccessModal(false)} className="text-text-secondary hover:text-text-primary cursor-pointer">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Access Lease Duration</label>
            <select
              value={accessDuration}
              onChange={(e) => setAccessDuration(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
            >
              {SUPERADMIN_SUPPORT_ACCESS_DURATIONS.map((d) => (
                <option key={d.minutes} value={d.minutes}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Access Scope</label>
            <select
              value={accessScope}
              onChange={(e) => setAccessScope(e.target.value as 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation')}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
            >
              <option value="Read-Only Diagnostics">Read-Only Diagnostics (Masked Member Records)</option>
              <option value="Full Troubleshooting Mutation">Full Troubleshooting Mutation (Audited Data Repair)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Mandatory Justification *</label>
            <textarea maxLength={1000}
              rows={3}
              placeholder="e.g. Diagnosing corrupted student seat assignment ledger for Ticket #TKT-991"
              value={accessJustification}
              onChange={(e) => setAccessJustification(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border text-xs text-text-secondary space-y-1">
            <p className="flex items-center gap-1.5 text-success-text font-semibold">
              <ShieldCheck size={13} />
              Privacy Governance Rule
            </p>
            <p>
              Access automatically expires when duration lapses. Every member query during this session will be logged to immutable SuperAdmin audit logs.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setShowGrantAccessModal(false)}
            className="px-3.5 py-1.5 rounded-xl text-xs text-text-secondary hover:text-text-primary active:scale-[0.97] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onGrantAccessSubmit}
            className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary text-xs font-bold text-on-primary shadow-md cursor-pointer active:scale-[0.97]"
          >
            {t('COPY.GRANT_ACCESS')}
          </button>
        </div>
      </div>
    </div>
  );
}
