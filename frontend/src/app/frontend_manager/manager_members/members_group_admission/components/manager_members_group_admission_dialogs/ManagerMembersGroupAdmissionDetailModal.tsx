'use client';

// RESPONSIBILITY: Display detailed batch info and enrolled members from GET /group-admission/:id.
import {
  fetchManagerGroupBatchDetail,
  type ManagerMembersGroupBatchDetail,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { formatGroupAdmissionInr } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { Loader2, Users2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ManagerMembersGroupAdmissionDetailModalProps {
  batchId: string | null;
  onClose: () => void;
}

export function ManagerMembersGroupAdmissionDetailModal({
  batchId,
  onClose,
}: ManagerMembersGroupAdmissionDetailModalProps) {
  const [detail, setDetail] = useState<ManagerMembersGroupBatchDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!batchId) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    let cancelled = false;
    setIsLoading(true);
    setErrorMsg(null);
    setDetail(null);
    void fetchManagerGroupBatchDetail(batchId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg('Unable to load batch details. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      if (openerRef.current?.isConnected) openerRef.current.focus();
    };
  }, [batchId, onClose]);

  if (!batchId) return null;
  const shortCode = `GRP-${batchId.replaceAll('-', '').slice(0, 8).toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-detail-modal-title"
      data-testid="manager-group-detail-modal"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="min-w-0">
            <h2 id="group-detail-modal-title" className="text-base sm:text-lg font-bold text-primary-text flex items-center gap-2 truncate">
              <Users2 size={18} className="text-primary-text shrink-0" />
              <span className="truncate">{detail?.groupName ?? 'Group Batch Details'}</span>
            </h2>
            <p className="text-xs font-mono text-text-secondary mt-0.5" title={batchId}>{shortCode} · {batchId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close batch details"
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-10" role="status">
              <Loader2 className="w-6 h-6 text-primary-text motion-safe:animate-spin" aria-hidden="true" />
            </div>
          ) : errorMsg ? (
            <p role="alert" className="p-3 rounded-lg border border-danger bg-danger-bg text-danger-text text-xs">{errorMsg}</p>
          ) : detail ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Organization</span>
                  <span className="font-semibold text-primary-text">{detail.organizationName || '—'}</span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Coordinator</span>
                  <span className="font-semibold text-primary-text">{detail.coordinatorName || '—'}</span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Phone</span>
                  <span className="font-mono font-semibold text-primary-text">{detail.coordinatorPhone || '—'}</span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Total Paid</span>
                  <span className="font-semibold text-success-text">{formatGroupAdmissionInr((detail.totalFeeMinor ?? 0) / 100)}</span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Balance Due</span>
                  <span className={`font-semibold ${(detail.dueMinor ?? 0) > 0 ? 'text-danger-text' : 'text-success-text'}`}>
                    {formatGroupAdmissionInr((detail.dueMinor ?? 0) / 100)}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Group Discount</span>
                  <span className="font-semibold text-warning-text">{formatGroupAdmissionInr((detail.discountMinor ?? 0) / 100)}</span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-surface">
                  <span className="text-text-secondary block">Status</span>
                  <span className="font-semibold text-primary-text">{detail.status}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                  Enrolled Members ({detail.members?.length ?? 0})
                </h3>
                {!detail.members || detail.members.length === 0 ? (
                  <p className="text-xs text-text-secondary py-4 text-center border border-border rounded-xl bg-surface">
                    No member records found for this batch.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-xs text-left min-w-[420px]">
                      <thead className="bg-surface-highlight border-b border-border text-text-secondary uppercase">
                        <tr>
                          <th className="py-2 px-3">Smart ID</th>
                          <th className="py-2 px-3">Name</th>
                          <th className="py-2 px-3">Phone</th>
                          <th className="py-2 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.members.map((m) => (
                          <tr key={m.id} className="border-b border-border last:border-b-0">
                            <td className="py-2 px-3 font-mono font-semibold text-primary-text">{m.smartId}</td>
                            <td className="py-2 px-3 font-medium text-primary-text">{m.name}</td>
                            <td className="py-2 px-3 font-mono text-text-secondary">{m.phone}</td>
                            <td className="py-2 px-3">{m.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
