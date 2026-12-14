'use client';

import { Armchair, Calendar, CheckCircle2, Clock, Phone } from 'lucide-react';

interface ManagerSeatsMatrixStudentProfileBentoProps {
  seatId: string;
  shift: string;
  shiftDisplay: string;
  expiry: string;
  isExpiring: boolean;
  maskedPhone: string;
}

/** 4-block bento summary of seat, shift timings, plan expiry, and masked phone details. */
export function ManagerSeatsMatrixStudentProfileBento({
  seatId,
  shift,
  shiftDisplay,
  expiry,
  isExpiring,
  maskedPhone,
}: ManagerSeatsMatrixStudentProfileBentoProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div className="p-3.5 rounded-2xl bg-surface border border-border flex items-start gap-3 hover:border-primary motion-safe:transition-colors">
        <div className="w-9 h-9 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
          <Armchair size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-micro font-bold text-text-secondary uppercase tracking-wider block">
            Assigned Desk
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-sm font-black font-mono text-text-primary bg-primary-subtle px-2 py-0.5 rounded-md">
              S-{seatId}
            </span>
            <span className="text-micro font-semibold text-text-secondary truncate">
              AC Silent Hall
            </span>
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-surface border border-border flex items-start gap-3 hover:border-primary motion-safe:transition-colors">
        <div className="w-9 h-9 rounded-xl bg-success-bg text-success flex items-center justify-center shrink-0">
          <Clock size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-micro font-bold text-text-secondary uppercase tracking-wider block">
            Shift Timings
          </span>
          <p className="text-xs font-bold text-text-primary mt-0.5 truncate">{shift} Slot</p>
          <p className="text-micro text-text-secondary font-mono mt-0.5 truncate">{shiftDisplay}</p>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-surface border border-border flex items-start gap-3 hover:border-primary motion-safe:transition-colors">
        <div className="w-9 h-9 rounded-xl bg-warning-bg text-warning flex items-center justify-center shrink-0">
          <Calendar size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-micro font-bold text-text-secondary uppercase tracking-wider block">
            Plan Expiry
          </span>
          <p className={`text-xs font-bold mt-0.5 ${isExpiring ? 'text-warning' : 'text-text-primary'}`}>
            {expiry}
          </p>
          <p className="text-micro text-text-secondary mt-0.5">Monthly Reserved Plan</p>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-surface border border-border flex items-start gap-3 hover:border-primary motion-safe:transition-colors">
        <div className="w-9 h-9 rounded-xl bg-info-bg text-info flex items-center justify-center shrink-0">
          <Phone size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-micro font-bold text-text-secondary uppercase tracking-wider block">
            Phone & SMS Alerts
          </span>
          <p className="text-xs font-bold text-text-primary font-mono mt-0.5">{maskedPhone}</p>
          <p className="text-micro text-success flex items-center gap-1 mt-0.5">
            <CheckCircle2 size={11} /> Auto Reminders Enabled
          </p>
        </div>
      </div>
    </div>
  );
}
