'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { UserCheck, X, ShieldAlert, ExternalLink, Lock, AlertTriangle } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { toast } from 'sonner';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';
import { SUPERADMIN_LIBRARIES_IMPERSONATION_SCHEMA } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';

interface SuperadminLibrariesImpersonateModalProps {
  library: SuperadminLibrariesLibrary;
  onConfirmImpersonate?: (payload: { reason: string; ticketRef?: string }) => Promise<unknown>;
  onClose: () => void;
}

export default function SuperadminLibrariesImpersonateModal({
  library,
  onConfirmImpersonate,
  onClose,
}: SuperadminLibrariesImpersonateModalProps) {
  useModalScrollLock(true);
  const [reason, setReason] = useState('');
  const [ticketRef, setTicketRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = SUPERADMIN_LIBRARIES_IMPERSONATION_SCHEMA.safeParse({ reason, ticketRef });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Valid reason and ticket reference are required.', {
        id: 'superadmin:libraries_overview:impersonate-validation',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      if (onConfirmImpersonate) {
        await onConfirmImpersonate(parsed.data);
      }
      if (typeof window !== 'undefined') {
        const target = `${SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES.SUPERADMIN_LIBRARIES_OVERVIEW_URLS.IMPERSONATE_ADMIN_TARGET}?impersonateTenant=${encodeURIComponent(library.id)}`;
        window.open(target, '_blank', 'noopener,noreferrer');
      }
      toast.success(`Authorized Impersonation: Launched Admin session for "${library.name}" (Audit Logged).`, {
        id: `superadmin:libraries_overview:impersonate-success:${library.id}`,
      });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to launch impersonated admin session.', {
        id: 'superadmin:libraries_overview:impersonate-error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="impersonate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-dialog text-text-primary">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close impersonation dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4 border-b border-border pb-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle border border-border flex items-center justify-center text-primary-text shrink-0">
            <UserCheck size={20} />
          </div>
          <div>
            <h3 id="impersonate-modal-title" className="text-base font-bold text-text-primary">
              Login as Library Admin (Impersonation Mode)
            </h3>
            <p className="text-xs text-text-secondary">Secure Read/Write Administrative Delegation Session</p>
          </div>
        </div>

        <form onSubmit={handleLaunch} className="space-y-4 text-xs">
          {/* Target Facility Overview */}
          <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2 text-text-secondary">
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">Target Facility:</span>
              <span className="font-bold text-text-primary text-right">{library.name} ({library.id})</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">Primary Administrator:</span>
              <span className="font-semibold text-primary-text text-right">{library.owner}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary">Admin Email:</span>
              <span className="font-mono text-text-primary text-right break-all">{library.email || '—'}</span>
            </div>
          </div>

          {/* Security & Compliance Notice */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl border border-border bg-warning-bg text-warning-text">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <strong>Audit Policy:</strong> Impersonation sessions are cryptographically signed. All modifications will be attributed to your SuperAdmin credential in the immutable audit trail.
            </div>
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Support Reason (Mandatory for SOC-2 Compliance)</label>
            <input maxLength={250}
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring"
              required
            />
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Linked Support Ticket Reference</label>
            <input maxLength={100}
              type="text"
              value={ticketRef}
              onChange={(e) => setTicketRef(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary font-mono focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card cursor-pointer disabled:opacity-50"
            >
              <ExternalLink size={14} />
              <span>{isSubmitting ? 'Authorizing...' : 'Launch Impersonated Admin Session'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
