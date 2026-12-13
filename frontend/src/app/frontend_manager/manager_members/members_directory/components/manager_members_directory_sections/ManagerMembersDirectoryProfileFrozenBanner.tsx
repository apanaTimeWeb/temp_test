'use client';

import { PauseCircle, PlayCircle } from 'lucide-react';

interface LeaveDetails {
  days?: number;
  startDate?: string;
  endDate?: string;
  reason?: string;
  notes?: string;
}

export function ManagerMembersDirectoryProfileFrozenBanner({
  leaveDetails,
  onResumeMember,
}: {
  leaveDetails?: LeaveDetails;
  onResumeMember: () => void;
}) {
  return (
    <div className="p-4 rounded-xl md-freeze-banner border border-info/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-info-bg border border-info/40 text-info flex items-center justify-center shrink-0 mt-0.5">
          <PauseCircle size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-info text-sm">Membership Currently Paused / Frozen</span>
            <span className="px-2 py-0.5 rounded-full text-micro font-bold bg-info-bg text-info border border-info/40">
              {leaveDetails?.days || 15} Days Leave
            </span>
          </div>
          <p className="text-secondary mt-1">
            <span>Duration: </span>
            <span className="font-semibold text-primary">
              {leaveDetails?.startDate || 'Today'} to {leaveDetails?.endDate || '15 days'}
            </span>
            <span className="mx-2 text-secondary">•</span>
            <span>Reason: </span>
            <span className="font-semibold text-info">{leaveDetails?.reason || 'Home visit / Exams'}</span>
          </p>
          {leaveDetails?.notes && (
            <p className="text-secondary text-micro mt-0.5 italic">Remarks: &quot;{leaveDetails.notes}&quot;</p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onResumeMember}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-info hover:opacity-90 text-primary-foreground font-bold text-xs shadow-md motion-safe:transition-all cursor-pointer shrink-0 self-start sm:self-auto"
      >
        <PlayCircle size={14} />
        <span>Resume / Unfreeze Now</span>
      </button>
    </div>
  );
}
