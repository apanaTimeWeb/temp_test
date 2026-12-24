'use client';
// RESPONSIBILITY: Display branch-level audit logs and history trail.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Clock, ShieldCheck } from 'lucide-react';
import type { SuperadminBranchRecord, BranchAuditLog } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewActivityModalProps {
  branch: SuperadminBranchRecord;
  logs: BranchAuditLog[];
  onClose: () => void;
}

export default function SuperadminBranchesOverviewActivityModal({ branch, logs, onClose }: SuperadminBranchesOverviewActivityModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(mounted);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, onClose]);

  const branchLogs = logs.filter((l) => l.branchId === branch.id);
  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-activity-title"
        className="relative w-full max-w-xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close branch audit logs dialog"
          className="inline-flex min-h-11 min-w-11 items-center justify-center absolute top-3 right-3 text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-purple-bg border border-border text-purple-text">
            <Clock size={22} />
          </div>
          <div>
            <h2 id="superadmin-branch-activity-title" className="text-lg font-bold text-text-primary">Branch Activity & Audit Trail</h2>
            <p className="text-xs text-text-secondary">{branch.name} ({branch.code})</p>
          </div>
        </div>

        <div className="my-4 max-h-[60vh] overflow-y-auto space-y-3 pr-1">
          {branchLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-text-secondary">
              No recent audit records logged for this branch.
            </div>
          ) : (
            branchLogs.map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl border border-border bg-card space-y-1 text-xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold px-2 py-0.5 rounded bg-purple-bg text-purple-text border border-border">
                    {log.action}
                  </span>
                  <span className="text-text-secondary">{log.timestamp}</span>
                </div>
                <p className="font-medium text-text-primary pt-1">{log.details}</p>
                {log.reason && <p className="text-text-secondary italic text-xs">Reason: {log.reason}</p>}
                <p className="text-xs text-text-secondary flex items-center gap-1 pt-1">
                  <ShieldCheck size={11} className="text-success-text" />
                  <span>Actor: {log.performedBy}</span>
                </p>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-5 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border text-xs font-bold text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            Close Audit Logs
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
