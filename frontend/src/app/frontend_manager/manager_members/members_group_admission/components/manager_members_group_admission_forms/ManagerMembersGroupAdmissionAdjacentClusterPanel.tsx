'use client';

import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import type { SeatCluster } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionAdjacentSeats';
import { Armchair, Users } from 'lucide-react';

interface AdjacentClusterPanelProps {
  manualRows: GroupStudentEntry[];
  clusters: SeatCluster[];
  selectedClusterId: string;
  onAllocateAdjacent: (clusterId?: string) => void;
}

export function ManagerMembersGroupAdmissionAdjacentClusterPanel({
  manualRows,
  clusters,
  selectedClusterId,
  onAllocateAdjacent,
}: AdjacentClusterPanelProps) {
  return (
    <div className="shrink-0 p-3 sm:p-3.5 rounded-xl border border-primary bg-surface space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Armchair size={17} className="text-primary-text shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-primary-text">Smart Adjacent Seat Allocation (For Friends &amp; Groups)</h4>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-primary">
                Live Seats
              </span>
            </div>
            <p className="text-xs text-text-secondary">
              Auto-allocate contiguous free desks from your branch so friends and batchmates sit side-by-side.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onAllocateAdjacent(selectedClusterId)}
          disabled={clusters.length === 0}
          className="min-h-11 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card flex items-center justify-center gap-1.5 motion-safe:transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          title="Allocate contiguous adjacent seats for all students in this batch"
        >
          <Users size={14} />
          <span>1-Click Auto Assign Adjacent Seats</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
        <span className="text-xs text-text-secondary font-medium">Select Table / Zone:</span>
        {clusters.length === 0 ? (
          <span className="text-xs text-text-secondary italic">No free seats available in this branch.</span>
        ) : clusters.map((cluster) => {
          const isSelected = selectedClusterId === cluster.id;
          const hasCapacity = cluster.seats.length >= manualRows.length;
          return (
            <button
              key={cluster.id}
              type="button"
              onClick={() => onAllocateAdjacent(cluster.id)}
              className={`min-h-11 px-2.5 py-1 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-primary-subtle border-primary text-primary-text font-bold'
                  : 'bg-card border-border text-text-secondary hover:text-primary-text hover:border-primary'
              }`}
            >
              <span>{cluster.name}</span>
              <span className="text-xs opacity-75 font-mono">
                ({cluster.seats[0]}–{cluster.seats[Math.min(cluster.seats.length - 1, Math.max(0, manualRows.length - 1))]})
              </span>
              {hasCapacity && (
                <span className="w-1.5 h-1.5 rounded-full bg-success" title="Has enough contiguous seats" />
              )}
            </button>
          );
        })}
      </div>

      {manualRows.some((r) => r.seatPreference && r.seatPreference !== 'Any Seat') && (
        <div className="p-2 rounded-lg bg-surface border border-border flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-xs text-text-secondary font-semibold shrink-0">Assigned Desks:</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {manualRows.map((row, idx) => (
              <div
                key={row.id}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-subtle border border-primary text-primary-text font-mono text-xs font-bold"
              >
                <span>{row.seatPreference || '—'}</span>
                <span className="text-xs font-sans font-normal opacity-80 max-w-[80px] truncate">
                  ({row.name.trim() || `Student ${idx + 1}`})
                </span>
                {idx < manualRows.length - 1 && <span className="text-text-secondary font-sans font-normal ml-1">↔</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
