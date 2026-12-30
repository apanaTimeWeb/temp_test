'use client';

import React from 'react';
import { Key, ShieldCheck, X } from 'lucide-react';
import { SUPERADMIN_SUPPORT_ACCESS_DURATIONS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminSupportTicketsGrantAccessModalProps {
  showGrantAccessModal: boolean;
  setShowGrantAccessModal: (val: boolean) => void;
  accessDuration: number;
  setAccessDuration: (val: number) => void;
  accessScope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation';
  setAccessScope: (val: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation') => void;
  accessJustification: string;
  setAccessJustification: (val: string) => void;
  granteeUserId: string;
  setGranteeUserId: (val: string) => void;
  leaseAgents: Array<{ id: string; displayName: string; roleName: string }>;
  isLeaseSubmitting: boolean;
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
  granteeUserId,
  setGranteeUserId,
  leaseAgents,
  isLeaseSubmitting,
  onGrantAccessSubmit,
  t,
}: SuperadminSupportTicketsGrantAccessModalProps) {
  if (!showGrantAccessModal) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-150"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setShowGrantAccessModal(false); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="grant-access-modal-title"
        className="bg-card border border-border rounded-2xl p-5 sm:p-6 max-w-lg w-full space-y-4 shadow-sm text-text-primary my-auto motion-safe:animate-in zoom-in-95 motion-safe:duration-150 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text"><Key size={18} /></div>
            <div>
              <h3 id="grant-access-modal-title" className="text-sm font-bold text-text-primary">{t('COPY.GRANT_MODAL_TITLE')}</h3>
              <p className="text-xs text-text-secondary">{t('COPY.GRANT_MODAL_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGrantAccessModal(false)}
            aria-label={t('COPY.CLOSE_DIALOG')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label htmlFor="grant-access-grantee" className="block text-xs font-semibold text-text-secondary mb-1">Grantee Support Agent (Dual-Control)</label>
            <select
              id="grant-access-grantee"
              value={granteeUserId}
              onChange={(e) => setGranteeUserId(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
            >
              <option value="">Select target support agent...</option>
              {leaseAgents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.displayName} ({agent.roleName})</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="grant-access-duration" className="block text-xs font-semibold text-text-secondary mb-1">{t('COPY.GRANT_DURATION_LABEL')}</label>
            <select
              id="grant-access-duration"
              value={accessDuration}
              onChange={(e) => setAccessDuration(Number(e.target.value))}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
            >
              {SUPERADMIN_SUPPORT_ACCESS_DURATIONS.map((d) => (
                <option key={d.minutes} value={d.minutes}>{d.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="grant-access-scope" className="block text-xs font-semibold text-text-secondary mb-1">{t('COPY.GRANT_SCOPE_LABEL')}</label>
            <select
              id="grant-access-scope"
              value={accessScope}
              onChange={(e) => setAccessScope(e.target.value as 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation')}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
            >
              <option value="Read-Only Diagnostics">{t('COPY.GRANT_SCOPE_READONLY')}</option>
              <option value="Full Troubleshooting Mutation">{t('COPY.GRANT_SCOPE_MUTATION')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="grant-access-justification" className="block text-xs font-semibold text-text-secondary mb-1">{t('COPY.GRANT_JUSTIFICATION_LABEL')}</label>
            <textarea
              id="grant-access-justification"
              maxLength={1000}
              rows={3}
              placeholder={t('COPY.GRANT_JUSTIFICATION_PLACEHOLDER')}
              value={accessJustification}
              onChange={(e) => setAccessJustification(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-info-bg border border-info text-xs text-text-secondary space-y-1">
            <p className="flex items-center gap-1.5 text-info-text font-semibold"><ShieldCheck size={13} />Persisted DB Lease + Immutable Audit Log</p>
            <p className="text-text-primary">Stored in <code>public.support_access_grants</code> with dual-control enforcement (grantee must differ from grantor). Append-only: revoked via <code>revoked_at</code>, never deleted.</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            disabled={isLeaseSubmitting}
            onClick={() => setShowGrantAccessModal(false)}
            className="min-h-11 px-4 py-2 rounded-xl text-xs text-text-secondary hover:text-text-primary motion-safe:active:scale-[0.97] cursor-pointer disabled:opacity-50"
          >
            {t('COPY.CONFIRM_DIALOG_CANCEL')}
          </button>
          <button
            type="button"
            disabled={isLeaseSubmitting}
            onClick={onGrantAccessSubmit}
            className="min-h-11 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-md cursor-pointer motion-safe:active:scale-[0.97] disabled:opacity-50"
          >
            {isLeaseSubmitting ? 'Granting...' : t('COPY.GRANT_ACCESS')}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
