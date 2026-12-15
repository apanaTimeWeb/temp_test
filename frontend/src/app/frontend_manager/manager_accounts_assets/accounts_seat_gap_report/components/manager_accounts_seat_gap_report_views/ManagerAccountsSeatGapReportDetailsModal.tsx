'use client';

import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { formatSeatGapDailyRate } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { AlertTriangle, Calendar, CheckCircle2, Clock, IndianRupee, Layers, Printer, Target, Wrench, X } from 'lucide-react';
import { useEffect } from 'react';

interface ManagerAccountsSeatGapReportDetailsModalProps {
  isOpen: boolean;
  seat: GapRow | null;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onToggleStatus?: (seat: GapRow) => void;
  onRetargetLeads?: (seat: GapRow) => void;
}

export function ManagerAccountsSeatGapReportDetailsModal({
  isOpen,
  seat,
  formatCurrency,
  onClose,
  onToggleStatus,
  onRetargetLeads,
}: ManagerAccountsSeatGapReportDetailsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !seat) return null;

  const isCritical = seat.gapDays > 20;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-details-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs motion-safe:animate-in fade-in motion-safe:duration-fast"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                isCritical
                  ? 'bg-danger-bg text-danger dark:text-danger border-danger-bg'
                  : 'bg-warning-bg text-warning dark:text-warning border-warning-bg'
              }`}
            >
              <AlertTriangle size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-micro font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  SEAT {seat.seatNo}
                </span>
                <span className="text-micro px-2 py-0.5 rounded-full bg-surface-highlight border border-border text-text-secondary uppercase font-semibold">
                  {seat.shift} Shift
                </span>
              </div>
              <h2 id="seat-details-title" className="text-base font-bold text-text-primary mt-1">
                Seat {seat.seatNo} — Floor {seat.floor}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Current Vacancy Status Banner */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-highlight border border-border">
          <span className="text-xs text-text-secondary font-medium">Occupancy Condition:</span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              seat.status === 'vacant'
                ? 'bg-warning-bg text-warning dark:text-warning border border-warning-bg'
                : 'bg-danger-bg text-danger dark:text-danger border border-danger-bg'
            }`}
          >
            {seat.status === 'vacant' ? (
              <>
                <Clock size={13} /> Vacant ({seat.gapDays} Days)
              </>
            ) : (
              <>
                <Wrench size={13} /> Maintenance / Blocked
              </>
            )}
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-micro text-text-secondary flex items-center gap-1.5 font-medium">
              <Calendar size={12} className="text-text-primary" /> Last Occupied Date
            </span>
            <p className="font-semibold text-text-primary">{seat.lastOccupied}</p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-micro text-text-secondary flex items-center gap-1.5 font-medium">
              <Clock size={12} className="text-warning" /> Total Gap Duration
            </span>
            <p className={`font-semibold ${isCritical ? 'text-danger dark:text-danger' : 'text-warning dark:text-warning'}`}>
              {seat.gapDays} Consecutive Days Vacant
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-micro text-text-secondary flex items-center gap-1.5 font-medium">
              <IndianRupee size={12} className="text-danger dark:text-danger" /> Estimated Revenue Loss
            </span>
            <p className="font-semibold text-danger dark:text-danger text-sm">
              {formatCurrency(seat.revenueLoss)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-micro text-text-secondary flex items-center gap-1.5 font-medium">
              <Layers size={12} className="text-text-primary" /> Branch Location
            </span>
            <p className="font-semibold text-text-primary">Floor {seat.floor} · {seat.shift} Shift</p>
          </div>
        </div>

        {/* Recommendation Box */}
        <div className="p-3 rounded-xl bg-primary-subtle border border-border space-y-1">
          <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
            <CheckCircle2 size={13} /> Allocation Recommendation
          </span>
          <p className="text-micro text-text-secondary leading-relaxed">
            Prioritize this seat for upcoming member admissions or temporary trial passes to recover estimated daily revenue of {formatSeatGapDailyRate()}.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-xs"
          >
            <Printer size={14} /> Print Seat Audit
          </button>

          <div className="flex items-center gap-2 justify-end flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-xs"
            >
              Close
            </button>
            {seat.status === 'vacant' && onRetargetLeads && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRetargetLeads(seat);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-primary bg-primary-soft hover:bg-primary-soft text-primary-text text-xs font-semibold shadow-xs cursor-pointer motion-safe:transition-all"
              >
                <Target size={14} />
                <span>Retarget Inquiries</span>
              </button>
            )}
            {onToggleStatus && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onToggleStatus(seat);
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shadow-xs cursor-pointer motion-safe:transition-all border ${
                  seat.status === 'vacant'
                    ? 'border-warning-bg bg-warning-bg text-warning dark:text-warning hover:bg-warning-bg'
                    : 'border-success-bg bg-success-bg text-success dark:text-success hover:bg-success-bg'
                }`}
              >
                {seat.status === 'vacant' ? (
                  <>
                    <Wrench size={14} /> Send to Maintenance
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} /> Mark as Vacant
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportDetailsModal;
