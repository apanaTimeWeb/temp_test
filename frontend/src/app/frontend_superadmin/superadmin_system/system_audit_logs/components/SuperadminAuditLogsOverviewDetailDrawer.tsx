'use client';
/** Responsibility: Superadmin Audit Logs Detail Drawer; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Shield, X, Clock, User, Building2, Globe, FileText, CheckCircle2, Copy, Smartphone, Hash, HelpCircle } from 'lucide-react';
import SuperadminAuditLogsOverviewActionBadge from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewActionBadge';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_AUDIT_LOGS_DETAIL_DRAWER_SELECTOR } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/constants/SuperadminAuditLogsOverviewStaticConstants';
import type { SuperadminAuditLogsDetailDrawerProps } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewDetailDrawerComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { toast } from 'sonner';

export default function SuperadminAuditLogsOverviewDetailDrawer({ log, onClose }: SuperadminAuditLogsDetailDrawerProps) {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS');
  const drawerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useModalScrollLock(true);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!drawerRef.current) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = () => drawerRef.current ? Array.from<HTMLElement>(drawerRef.current.querySelectorAll<HTMLElement>(SUPERADMIN_AUDIT_LOGS_DETAIL_DRAWER_SELECTOR)) : [];
    getFocusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) { event.preventDefault(); drawerRef.current?.focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [onClose]);

  const handleCopyId = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(log.id)
        .then(() => {
          toast.success(`Copied Audit Record ID: ${log.id}`, {
            id: `superadmin:audit:copy-id:${log.id}`,
          });
        })
        .catch(() => {
          toast.error('Unable to copy to clipboard', {
            id: `superadmin:audit:copy-id-err:${log.id}`,
          });
        });
    }
  };

  const handleCopyJson = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(JSON.stringify(log, null, 2))
        .then(() => {
          toast.success('Audit record payload copied to clipboard', {
            id: `superadmin:audit:copy-json:${log.id}`,
          });
        })
        .catch(() => {
          toast.error('Unable to copy to clipboard', {
            id: `superadmin:audit:copy-json-err:${log.id}`,
          });
        });
    }
  };

  const drawerContent = (
    <div
      className="sa-panel-overlay fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex justify-end motion-safe:animate-in fade-in motion-safe:duration-200"
      role="presentation"
      onClick={onClose}
      data-testid="superadmin-superadmin-audit-logs-overview-detail-drawer-div-line-58"
    >
      <div className="sa-panel-backdrop sr-only" aria-hidden="true" />
      <div
        ref={drawerRef}
        className="sa-panel-drawer relative w-full max-w-lg bg-overlay border-l border-border text-text-primary shadow-dialog h-full flex flex-col overflow-hidden motion-safe:animate-in slide-in-from-right motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label={t("COPY.SAMPLE_AUDIT_ENTRY_ARIA_LABEL", { id: log.id })}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        data-testid="superadmin-superadmin-audit-logs-overview-detail-drawer-div-line-60"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-subtle border border-primary text-primary-text shrink-0">
              <Shield size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-primary">{log.id}</span>
                <span className="text-xs uppercase font-bold text-success-text bg-success-bg px-2 py-0.5 rounded-full border border-success">Tamper-Proof</span>
              </div>
              <h2 className="text-sm font-bold text-text-primary truncate mt-0.5">Audit Record Inspection</h2>
            </div>
          </div>
          <button
            type="button"
            className="sa-btn-icon min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-2 rounded-xl hover:bg-surface-hover motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shrink-0"
            aria-label={t("COPY.CLOSE_SAMPLE_AUDIT_ENTRY")}
            onClick={onClose}
            data-testid="superadmin-audit-logs-audit-logs-detail-drawer-close-sample-audit-entry-1"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* Action Badge & Timestamp Banner */}
          <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-surface">
            <div className="flex items-center gap-2">
              <span className="text-text-secondary font-medium">Operation:</span>
              <SuperadminAuditLogsOverviewActionBadge action={log.action} />
            </div>
            <span className="font-mono text-text-secondary flex items-center gap-1.5">
              <Clock size={13} className="text-primary-text" aria-hidden="true" />
              <span>{log.time}</span>
            </span>
          </div>

          {/* Operation Summary */}
          <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-text-secondary">
              <FileText size={13} className="text-primary-text" aria-hidden="true" />
              <span>Operation Summary & Evidence</span>
            </div>
            <p className="text-text-primary leading-relaxed whitespace-pre-wrap">{log.detail}</p>
          </div>

          {/* Audit Reason / Justification */}
          {log.reason && (
            <div className="rounded-xl border border-warning bg-warning-bg p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-warning-text">
                <HelpCircle size={13} className="text-warning-text" aria-hidden="true" />
                <span>Audit Reason & Justification</span>
              </div>
              <p className="text-text-primary leading-relaxed">{log.reason}</p>
            </div>
          )}

          {/* Before & After State Changes (if present) */}
          {(log.beforeValue || log.afterValue) && (
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Before / After State Audit</span>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded bg-danger-bg border border-danger text-danger-text font-mono text-xs">
                  <span className="text-xs text-text-secondary block font-sans">Before:</span>
                  {log.beforeValue || 'None'}
                </div>
                <div className="p-2 rounded bg-success-bg border border-success text-success-text font-mono text-xs">
                  <span className="text-xs text-text-secondary block font-sans">After:</span>
                  {log.afterValue || 'None'}
                </div>
              </div>
            </div>
          )}

          {/* Audit Metadata DL Grid */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Actor, Target & Technical Context</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><User size={11} className="text-success-text" aria-hidden="true" /> Performed By (Actor)</dt>
                <dd className="font-mono text-xs text-success-text font-semibold truncate mt-0.5">{log.user}</dd>
              </div>

              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><FileText size={11} className="text-info-text" aria-hidden="true" /> Target Entity</dt>
                <dd className="font-mono text-xs text-text-primary font-semibold truncate mt-0.5">{log.target}</dd>
              </div>

              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><Building2 size={11} className="text-info-text" aria-hidden="true" /> Module / Entity Scope</dt>
                <dd className="font-mono text-xs text-info-text font-semibold truncate mt-0.5">{log.entity}</dd>
              </div>

              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><Globe size={11} className="text-warning-text" aria-hidden="true" /> IP Address</dt>
                <dd className="font-mono text-xs text-warning-text font-semibold truncate mt-0.5">{log.ip}</dd>
              </div>

              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><Smartphone size={11} className="text-info-text" aria-hidden="true" /> Device / Client Context</dt>
                <dd className="font-mono text-xs text-info-text truncate mt-0.5">{log.device || '—'}</dd>
              </div>

              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dt className="text-xs font-semibold text-text-secondary flex items-center gap-1"><Hash size={11} className="text-primary-text" aria-hidden="true" /> Request ID</dt>
                <dd className="font-mono text-xs text-primary-text truncate mt-0.5">{log.requestId || '—'}</dd>
              </div>
            </dl>
          </div>

          {/* Cryptographic Compliance & WORM Notice */}
          <div className="rounded-xl border border-success bg-success-bg p-3 space-y-1 text-success-text">
            <div className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 size={14} className="text-success-text shrink-0" />
              <span>Immutable Audit Trail & Anti-Tamper Guarantee</span>
            </div>
            <p className="text-xs text-success-text leading-relaxed">
              WORM (Write Once, Read Many) compliance active. Sensitive logs cannot be deleted, modified, or truncated by normal users or tenant admins. Cryptographically signed with HMAC SHA-256 in compliance with ISO 27001 requirements.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-3.5 border-t border-border bg-surface shrink-0 gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyId}
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary bg-primary-subtle hover:bg-surface-hover text-xs font-semibold text-primary-text motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
            >
              <Copy size={12} aria-hidden="true" />
              <span>Copy ID</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
            >
              <FileText size={12} aria-hidden="true" />
              <span>Copy JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-1.5 rounded-xl bg-card border border-border hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(drawerContent, document.body);
}