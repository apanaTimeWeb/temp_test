'use client';
// RESPONSIBILITY: Display branch-level analytics and reports using live DB seat, member, and dues metrics.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, BarChart2, IndianRupee, Users, Armchair } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewReportsModalProps {
  branch: SuperadminBranchRecord;
  onClose: () => void;
}

export default function SuperadminBranchesOverviewReportsModal({ branch, onClose }: SuperadminBranchesOverviewReportsModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(mounted);

  const configuredSeats = Number(branch.configuredSeats ?? 0);
  const plannedCapacity = Number(branch.capacity ?? 0);
  const activeMembers = Number(branch.activeMembers ?? 0);
  const occupancyDenom = configuredSeats > 0 ? configuredSeats : plannedCapacity;
  const occupancyPercent = occupancyDenom > 0 ? Math.round((activeMembers / occupancyDenom) * 100) : 0;
  const pendingDues = Number(branch.memberDues ?? 0);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-reports-title"
        className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close branch analytics dialog"
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover cursor-pointer"
        >
          <X size={18} strokeWidth={2} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
            <BarChart2 size={18} strokeWidth={2} />
          </div>
          <div>
            <h2 id="superadmin-branch-reports-title" className="text-lg font-bold text-text-primary">Branch-Wise Performance Analytics</h2>
            <p className="text-xs text-text-secondary">{branch.name} ({branch.code})</p>
          </div>
        </div>

        <div className="my-5 space-y-3.5">
          {/* Dues */}
          <div className="p-3.5 rounded-xl border border-border bg-warning-bg flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <IndianRupee size={18} strokeWidth={2} className="text-warning-text" />
              <div>
                <p className="text-xs font-semibold text-text-primary">Pending Member Dues</p>
                <p className="text-xs text-text-secondary">Outstanding receivables on record</p>
              </div>
            </div>
            <span className="text-sm font-bold text-warning-text">₹{pendingDues.toLocaleString('en-IN')}</span>
          </div>

          {/* Seat Occupancy */}
          <div className="p-3.5 rounded-xl border border-border bg-info-bg flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Armchair size={18} strokeWidth={2} className="text-info-text" />
              <div>
                <p className="text-xs font-semibold text-text-primary">Real-Time Seat Occupancy</p>
                <p className="text-xs text-text-secondary">
                  {occupancyDenom > 0
                    ? `${activeMembers} of ${occupancyDenom} ${configuredSeats > 0 ? 'configured seats' : 'planned capacity'} occupied`
                    : 'No seats configured yet'}
                </p>
              </div>
            </div>
            <span className="text-sm font-bold text-info-text">{occupancyPercent}%</span>
          </div>

          {/* Active Members */}
          <div className="p-3.5 rounded-xl border border-border bg-success-bg flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Users size={18} strokeWidth={2} className="text-success-text" />
              <div>
                <p className="text-xs font-semibold text-text-primary">Active Enrolled Students</p>
                <p className="text-xs text-text-secondary">Active and trial members registered at branch</p>
              </div>
            </div>
            <span className="text-sm font-bold text-success-text">{activeMembers}</span>
          </div>

          {/* Configured Study Units */}
          <div className="p-3.5 rounded-xl border border-border bg-card flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Armchair size={18} strokeWidth={2} className="text-primary-text" />
              <div>
                <p className="text-xs font-semibold text-text-primary">Configured Seats / Planned Cap</p>
                <p className="text-xs text-text-secondary">Created seats vs branch capacity setting</p>
              </div>
            </div>
            <span className="text-sm font-bold text-text-primary">
              {plannedCapacity > 0 ? `${configuredSeats} / ${plannedCapacity} cap` : `${configuredSeats} seats`}
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border text-xs font-bold text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            Close Analytics
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
