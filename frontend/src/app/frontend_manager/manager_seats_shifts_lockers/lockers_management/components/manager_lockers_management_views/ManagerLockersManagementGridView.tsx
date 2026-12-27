'use client';

import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { isLockerDateExpired } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { formatManagerLockerInr } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import { AlertTriangle, CheckCircle2, DoorClosed, User } from 'lucide-react';

export interface ManagerLockersManagementGridViewProps {
  lockers: Locker[];
  onSelectLocker: (locker: Locker) => void;
  onShowAssign: (locker: Locker) => void;
}

export function ManagerLockersManagementGridView({
  lockers,
  onSelectLocker,
  onShowAssign,
}: ManagerLockersManagementGridViewProps) {
  if (lockers.length === 0) {
    return (
      <div className="p-12 text-center rounded-2xl border border-border bg-card">
        <DoorClosed size={36} className="mx-auto mb-3 text-text-secondary opacity-60" />
        <h3 className="text-sm font-semibold text-text-primary">No Lockers Found</h3>
        <p className="text-xs text-text-secondary mt-1">Try adjusting your search query or status filter.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-surface border border-border text-xs">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 font-medium text-text-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-success" />
            <span>Available (Free)</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-text-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-danger" />
            <span>Occupied (Click for Student Detail)</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-warning">
            <span className="w-2.5 h-2.5 rounded-full bg-warning motion-safe:animate-pulse" />
            <span>Plan Expired / Overdue</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-text-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-text-secondary border border-border" />
            <span>Under Maintenance</span>
          </div>
        </div>
        <span className="text-xs font-mono font-medium text-text-secondary">
          Total: {lockers.length} Lockers
        </span>
      </div>

      {/* Grid of Lockers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-6 2xl:grid-cols-8 gap-3">
        {lockers.map((locker) => {
          const isOccupied = locker.status === 'Occupied';
          const isFree = locker.status === 'Free';
          const isMaintenance = locker.status === 'Maintenance';
          const isExpired = (isOccupied || locker.status === 'Expired') && isLockerDateExpired(locker.expiryDate);

          return (
            <div
              key={locker.id || locker.lockerId}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (isOccupied || isExpired) {
                  onSelectLocker(locker);
                } else if (isFree) {
                  onShowAssign(locker);
                } else {
                  onSelectLocker(locker);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isOccupied || isExpired) onSelectLocker(locker);
                  else if (isFree) onShowAssign(locker);
                  else onSelectLocker(locker);
                }
              }}
              className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border motion-safe:transition-all cursor-pointer select-none text-left focus:outline-none focus:ring-2 focus:ring-primary ${
                isExpired
                  ? 'bg-card border-warning hover:border-warning hover:bg-warning-bg shadow-card ring-1 ring-warning'
                  : isOccupied
                  ? 'bg-card border-danger hover:border-danger hover:bg-danger-bg shadow-card hover:shadow-md'
                  : isFree
                  ? 'bg-card border-success hover:border-success hover:bg-success-bg shadow-card'
                  : 'bg-surface border-dashed border-border hover:border-primary opacity-85'
              }`}
            >
              {/* Locker Top: ID & Status Badge */}
              <div className="flex items-start justify-between gap-1 mb-2">
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${
                      isExpired
                        ? 'bg-warning-bg text-warning'
                        : isOccupied
                        ? 'bg-danger-bg text-danger'
                        : isFree
                        ? 'bg-success-bg text-success'
                        : 'bg-surface-highlight text-text-secondary'
                    }`}
                  >
                    <DoorClosed size={14} />
                  </div>
                  <div>
                    <span className="font-mono font-bold text-sm text-text-primary block leading-none">
                      {locker.lockerId}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      {locker.keyNumber?.trim() || 'Key: —'}
                    </span>
                  </div>
                </div>

                <span
                  className={`w-2 h-2 rounded-full shrink-0 mt-1 ${
                    isExpired ? 'bg-warning motion-safe:animate-pulse' : isOccupied ? 'bg-danger' : isFree ? 'bg-success' : 'bg-text-secondary'
                  }`}
                  title={isExpired ? 'Plan Expired' : locker.status}
                />
              </div>

              {/* Locker Body Content */}
              <div className="space-y-1">
                {isExpired ? (
                  <>
                    <div className="flex items-center gap-1 text-xs font-bold text-warning truncate">
                      <User size={12} className="shrink-0 text-warning" />
                      <span className="truncate">{locker.assignedTo}</span>
                    </div>
                    <div className="text-xs font-semibold text-warning truncate">
                      ⚠️ Plan Ended {locker.expiryDate}
                    </div>
                    {locker.lostKeyReported && (
                      <div className="text-xs font-bold text-danger">
                        {locker.lostKeyFine && locker.lostKeyFine > 0 ? `Key Lost (-${formatManagerLockerInr(locker.lostKeyFine)})` : 'Key Lost'}
                      </div>
                    )}
                    <div className="pt-1.5 text-xs font-bold text-warning group-hover:underline flex items-center gap-1">
                      <span>Action required</span>
                      <span aria-hidden="true">→</span>
                    </div>
                  </>
                ) : isOccupied ? (
                  <>
                    <div className="flex items-center gap-1 text-xs font-semibold text-danger truncate">
                      <User size={12} className="shrink-0 text-danger" />
                      <span className="truncate">{locker.assignedTo}</span>
                    </div>
                    <div className="text-xs text-text-secondary font-mono truncate">
                      {locker.studentId && locker.studentId !== '—' ? locker.studentId : 'Assigned'}
                    </div>
                    {locker.lostKeyReported && (
                      <div className="text-xs font-bold text-danger">
                        {locker.lostKeyFine && locker.lostKeyFine > 0 ? `Key Lost (-${formatManagerLockerInr(locker.lostKeyFine)})` : 'Key Lost'}
                      </div>
                    )}
                    <div className="pt-1.5 text-xs font-medium text-danger group-hover:underline flex items-center gap-1">
                      <span>View details</span>
                      <span aria-hidden="true">→</span>
                    </div>
                  </>
                ) : isFree ? (
                  <>
                    <div className="flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 size={12} className="shrink-0" />
                      <span>Available</span>
                    </div>
                    <div className="text-xs text-text-secondary font-mono">
                      {locker.keyNumber?.trim() ? `Key: ${locker.keyNumber.trim()}` : 'No key tag'}
                    </div>
                    <div className="pt-1.5 text-xs font-medium text-success group-hover:underline flex items-center gap-1">
                      <span>Allot Locker</span>
                      <span aria-hidden="true">+</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1 text-xs font-medium text-text-secondary">
                      <AlertTriangle size={12} className="shrink-0" />
                      <span>Maintenance</span>
                    </div>
                    <div className="text-xs text-text-secondary">Click to mark Free</div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

