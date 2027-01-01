'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, X, Zap } from 'lucide-react';
import { SUPERADMIN_SUPPORT_ESCALATION_TIERS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import SuperadminSupportTicketsGrantAccessModal from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsGrantAccessModal';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminSupportTicketsDetailModalsProps {
  showEscalateModal: boolean;
  setShowEscalateModal: (val: boolean) => void;
  escalateTier: (typeof SUPERADMIN_SUPPORT_ESCALATION_TIERS)[number];
  setEscalateTier: (val: (typeof SUPERADMIN_SUPPORT_ESCALATION_TIERS)[number]) => void;
  escalateReason: string;
  setEscalateReason: (val: string) => void;
  onEscalateSubmit: () => void;

  showResolveModal: boolean;
  setShowResolveModal: (val: boolean) => void;
  resolutionNotes: string;
  setResolutionNotes: (val: string) => void;
  rootCause: string;
  setRootCause: (val: string) => void;
  onResolveSubmit: () => void;

  showReopenModal: boolean;
  setShowReopenModal: (val: boolean) => void;
  reopenReason: string;
  setReopenReason: (val: string) => void;
  onReopenSubmit: () => void;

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

export default function SuperadminSupportTicketsDetailModals({
  showEscalateModal,
  setShowEscalateModal,
  escalateTier,
  setEscalateTier,
  escalateReason,
  setEscalateReason,
  onEscalateSubmit,

  showResolveModal,
  setShowResolveModal,
  resolutionNotes,
  setResolutionNotes,
  rootCause,
  setRootCause,
  onResolveSubmit,

  showReopenModal,
  setShowReopenModal,
  reopenReason,
  setReopenReason,
  onReopenSubmit,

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
}: SuperadminSupportTicketsDetailModalsProps) {
  return (
    <>
      {/* Escalate Modal Dialog */}
      {showEscalateModal && (
        <ModalPortal><div
          className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEscalateModal(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Escalate Support Ticket" className="bg-card border border-danger rounded-2xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-sm text-text-primary my-auto motion-safe:animate-in zoom-in-95 motion-safe:duration-150 ease-out" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2 text-danger-text">
                <Zap size={16} />
                <span>Escalate Support Ticket</span>
              </h3>
              <button type="button" onClick={() => setShowEscalateModal(false)} className="text-text-secondary hover:text-text-primary cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Target Escalation Tier</label>
                <select id="sup-support-tickets-detail-modals-escalate-tier" name="sup-support-tickets-detail-modals-escalate-tier"
                  value={escalateTier}
                  onChange={(e) => setEscalateTier(e.target.value as typeof SUPERADMIN_SUPPORT_ESCALATION_TIERS[number])}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
                >
                  {SUPERADMIN_SUPPORT_ESCALATION_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Reason for Escalation *</label>
                <textarea id="sup-support-tickets-detail-modals-escalate-reason" name="sup-support-tickets-detail-modals-escalate-reason" maxLength={1000}
                  rows={3}
                  placeholder="Describe why standard Tier-1 resolution is blocked..."
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus resize-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="min-h-11 px-3.5 py-1.5 rounded-xl text-xs text-text-secondary hover:text-text-primary motion-safe:active:scale-[0.97] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onEscalateSubmit}
                className="min-h-11 px-4 py-1.5 rounded-xl bg-danger-bg border border-danger hover:bg-surface-hover text-xs font-bold text-danger-text shadow-md cursor-pointer motion-safe:active:scale-[0.97]"
              >
                Confirm Escalation
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}

      {/* Resolve Modal Dialog */}
      {showResolveModal && (
        <ModalPortal><div
          className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowResolveModal(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Resolve Support Ticket" className="bg-card border border-success rounded-2xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-sm text-text-primary my-auto motion-safe:animate-in zoom-in-95 motion-safe:duration-150 ease-out" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2 text-success-text">
                <CheckCircle2 size={16} />
                <span>Resolve Support Ticket</span>
              </h3>
              <button type="button" onClick={() => setShowResolveModal(false)} className="text-text-secondary hover:text-text-primary cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Resolution Summary *</label>
                <textarea id="sup-support-tickets-detail-modals-resolution-notes" name="sup-support-tickets-detail-modals-resolution-notes" maxLength={1000}
                  rows={3}
                  placeholder="Describe the fix or actions taken to resolve the tenant issue..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Root Cause Analysis</label>
                <input id="sup-support-tickets-detail-modals-root-cause" name="sup-support-tickets-detail-modals-root-cause" maxLength={100}
                  type="text"
                  placeholder="e.g. Memory leak in background worker / Network gateway timeout"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="min-h-11 px-3.5 py-1.5 rounded-xl text-xs text-text-secondary hover:text-text-primary motion-safe:active:scale-[0.97] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onResolveSubmit}
                className="min-h-11 px-4 py-1.5 rounded-xl bg-success-bg border border-success hover:bg-surface-hover text-xs font-bold text-success-text shadow-md cursor-pointer motion-safe:active:scale-[0.97]"
              >
                Mark as Resolved
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}

      {/* Reopen Modal Dialog */}
      {showReopenModal && (
        <ModalPortal><div
          className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReopenModal(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Reopen Ticket" className="bg-card border border-info rounded-2xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-sm text-text-primary my-auto motion-safe:animate-in zoom-in-95 motion-safe:duration-150 ease-out" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2 text-info-text">
                <RotateCcw size={16} />
                <span>Reopen Ticket</span>
              </h3>
              <button type="button" onClick={() => setShowReopenModal(false)} className="text-text-secondary hover:text-text-primary cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Reason for Reopening *</label>
                <textarea id="sup-support-tickets-detail-modals-reopen-reason" name="sup-support-tickets-detail-modals-reopen-reason" maxLength={1000}
                  rows={3}
                  placeholder="Specify why the issue recurred or remains unresolved..."
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus resize-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                className="min-h-11 px-3.5 py-1.5 rounded-xl text-xs text-text-secondary hover:text-text-primary motion-safe:active:scale-[0.97] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onReopenSubmit}
                className="min-h-11 px-4 py-1.5 rounded-xl bg-info-bg border border-info hover:bg-surface-hover text-xs font-bold text-info-text shadow-md cursor-pointer motion-safe:active:scale-[0.97]"
              >
                Reopen Ticket
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}

      {/* Grant Time-Limited Support Access Modal */}
      <SuperadminSupportTicketsGrantAccessModal
        showGrantAccessModal={showGrantAccessModal}
        setShowGrantAccessModal={setShowGrantAccessModal}
        accessDuration={accessDuration}
        setAccessDuration={setAccessDuration}
        accessScope={accessScope}
        setAccessScope={setAccessScope}
        accessJustification={accessJustification}
        setAccessJustification={setAccessJustification}
        granteeUserId={granteeUserId}
        setGranteeUserId={setGranteeUserId}
        leaseAgents={leaseAgents}
        isLeaseSubmitting={isLeaseSubmitting}
        onGrantAccessSubmit={onGrantAccessSubmit}
        t={t}
      />
    </>
  );
}
