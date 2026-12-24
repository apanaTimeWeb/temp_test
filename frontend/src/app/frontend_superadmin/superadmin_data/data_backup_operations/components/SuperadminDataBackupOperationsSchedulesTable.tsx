// components/SuperadminDataBackupOperationsSchedulesTable.tsx
// RESPONSIBILITY: Renders the table of active automated backup schedules with search, status toggles, and frequency indicators. No direct API calls.
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import SuperadminDataBackupOperationsPagination from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsPagination';
import { CalendarClock, Edit3, Search, Trash2 } from 'lucide-react';
import type { SuperadminBackupSchedule } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import {
  formatFrequencyLabel,
  formatScopeLabel,
  formatStorageTargetLabel,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/superadmin_data_backup_operations_formatters';
import { displayValue } from '@/lib/display_value';

interface SuperadminDataBackupOperationsSchedulesTableProps {
  schedules: SuperadminBackupSchedule[];
  searchFilter: string;
  onSearchChange: (search: string) => void;
  onToggleStatus: (id: string, isActive: boolean) => void;
  onEditSchedule?: (schedule: SuperadminBackupSchedule) => void;
  onDeleteSchedule?: (schedule: SuperadminBackupSchedule) => void;
}

export function SuperadminDataBackupOperationsSchedulesTable({
  schedules,
  searchFilter,
  onSearchChange,
  onToggleStatus,
  onEditSchedule,
  onDeleteSchedule,
}: SuperadminDataBackupOperationsSchedulesTableProps) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [localSearch, setLocalSearch] = useState(searchFilter);

  useEffect(() => {
    setLocalSearch(searchFilter);
  }, [searchFilter]);

  useEffect(() => {
    if (localSearch === searchFilter) return;
    const timer = window.setTimeout(() => {
      onSearchChange(localSearch);
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [localSearch, searchFilter, onSearchChange]);

  const totalPages = Math.max(1, Math.ceil(schedules.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  const paginatedSchedules = useMemo(() => {
    return schedules.slice(safePage * pageSize, (safePage + 1) * pageSize);
  }, [schedules, safePage, pageSize]);
  return (
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden" data-testid="data_backup-schedules-table-container">
      {/* ── Table Toolbar ── */}
      <div className="p-4 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-surface">
        <div className="flex items-center gap-2">
          <CalendarClock size={18} className="text-primary-text" aria-hidden="true" />
          <h3 className="text-sm font-bold text-text-primary">Active Automated Backup Schedules</h3>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            id="backup-schedules-search"
            name="search"
            maxLength={100}
            type="text"
            aria-label="Search backup schedules"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search schedules..."
            className="min-h-11 w-full pl-9 pr-3 py-2 rounded-lg bg-input border border-border text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
          />
        </div>
      </div>

      {/* ── Table Content ── */}
      {schedules.length === 0 ? (
        <div className="p-8 text-center text-xs text-text-secondary">
          No schedules match your search query.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="whitespace-nowrap">
              <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-semibold">
                <th scope="col" className="py-3 px-4">Policy Name & Frequency</th>
                <th scope="col" className="py-3 px-4">Scope</th>
                <th scope="col" className="py-3 px-4">Target Storage</th>
                <th scope="col" className="py-3 px-4">Retention</th>
                <th scope="col" className="py-3 px-4">Next Run</th>
                <th scope="col" className="py-3 px-4">Status</th>
                <th scope="col" className="py-3 px-4 text-right">Switch Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedSchedules.map((schedule) => (
                <tr key={schedule.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-text-primary">{schedule.name}</div>
                    <div className="text-xs text-primary-text font-mono mt-0.5">
                      {formatFrequencyLabel(schedule.frequency)} ({schedule.cronExpression})
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-text-primary">
                    <span className="px-2 py-0.5 rounded bg-surface border border-border text-xs">
                      {formatScopeLabel(schedule.scope)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-text-secondary">
                    {formatStorageTargetLabel(schedule.storageTarget)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-text-primary tabular-nums">
                    {schedule.retentionDays} days
                  </td>
                  <td className="py-3.5 px-4 text-text-secondary">
                    {displayValue(schedule.nextRunTimestamp)}
                  </td>
                  <td className="py-3.5 px-4">
                    {schedule.isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-success-bg text-success-text border border-border shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                        ACTIVE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-danger-bg text-danger-text border border-border shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                        PAUSED
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2.5">
                      {onEditSchedule && (
                        <button
                          type="button"
                          onClick={() => onEditSchedule(schedule)}
                          className="min-h-11 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-colors cursor-pointer"
                          title={`Edit ${schedule.name}`}
                        >
                          <Edit3 size={12} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      )}
                      {onDeleteSchedule && (
                        <button
                          type="button"
                          onClick={() => onDeleteSchedule(schedule)}
                          aria-label={`Delete ${schedule.name}`}
                          className="min-h-11 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-xs font-semibold text-danger-text motion-safe:transition-colors cursor-pointer"
                          title={`Delete ${schedule.name}`}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                      <div className="flex flex-col items-end gap-1">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={schedule.isActive}
                          aria-label={schedule.isActive ? `Pause backup policy for ${schedule.name}` : `Resume backup policy for ${schedule.name}`}
                          onClick={() => onToggleStatus(schedule.id, !schedule.isActive)}
                          className={`relative flex items-center w-14 h-7 p-1 rounded-full cursor-pointer motion-safe:transition-all motion-safe:duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                            schedule.isActive
                              ? 'bg-success'
                              : 'bg-input border border-border'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 ease-out select-none ${
                              schedule.isActive
                                ? 'translate-x-7 text-success-text'
                                : 'translate-x-0 text-text-secondary'
                            }`}
                          >
                            <span className="text-xs leading-none select-none font-bold">⏻</span>
                          </span>
                        </button>

                        <span className="font-mono text-xs font-bold uppercase tracking-wider text-text-secondary select-none">
                          {schedule.isActive ? 'CLICK TO PAUSE' : 'CLICK TO ARM'}
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SuperadminDataBackupOperationsPagination
          page={safePage}
          pageSize={pageSize}
          totalItems={schedules.length}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(0);
          }}
          itemLabel="schedules"
        />
        </div>
      )}
    </div>
  );
}
