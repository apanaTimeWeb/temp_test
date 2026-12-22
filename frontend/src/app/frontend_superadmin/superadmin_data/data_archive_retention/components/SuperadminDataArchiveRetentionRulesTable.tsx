'use client';

import SuperadminDataArchiveRetentionPagination from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionPagination';
// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRulesTable.tsx
/**
 * @file SuperadminDataArchiveRetentionRulesTable.tsx
 * @description Data Retention Rules & Automated Auto-Purge Scheduler Configuration (Feature 8).
 */

import React from 'react';
import { Clock, ShieldAlert, Settings, HardDrive, AlertOctagon } from 'lucide-react';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import {
  formatDaysToYearsOrDays,
  formatTimestamp,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

interface RulesTableProps {
  rules: RetentionRuleRecord[];
  onEditRule: (rule: RetentionRuleRecord) => void;
}

export function SuperadminDataArchiveRetentionRulesTable({
  rules,
  onEditRule,
}: RulesTableProps) {
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);

  const paginatedRules = React.useMemo(() => {
    return rules.slice(page * pageSize, (page + 1) * pageSize);
  }, [rules, page, pageSize]);
  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Data Retention & Auto-Purge Policies (Feature 8)
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Configure how long closed records, circulation logs, and audits are preserved before archival or purge.
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">Entity Category</th>
              <th scope="col" className="py-3 px-4">Retention Duration</th>
              <th scope="col" className="py-3 px-4">Post-Retention Action</th>
              <th scope="col" className="py-3 px-4">Storage Tier</th>
              <th scope="col" className="py-3 px-4">Auto-Purge Schedule</th>
              <th scope="col" className="py-3 px-4">Status & Holds</th>
              <th scope="col" className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {paginatedRules.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 px-4 text-center text-text-secondary">
                  No retention rules configured yet.
                </td>
              </tr>
            ) : paginatedRules.map((rule) => (
              <tr
                key={rule.id}
                className="hover:bg-surface-hover motion-safe:transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-text-primary font-mono text-xs">
                        {rule.entityType}
                      </span>
                      <span className="text-xs text-text-secondary block max-w-xs truncate">
                        {rule.description}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-surface text-text-primary border border-border">
                    {formatDaysToYearsOrDays(rule.retentionPeriodDays)}
                  </span>
                </td>

                <td className="py-3 px-4">
                  {rule.postRetentionAction === 'ARCHIVE_TO_COLD_STORAGE' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-info-text">
                      <HardDrive className="w-3.5 h-3.5 text-info-text" aria-hidden="true" />
                      Cold Storage Vault
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-danger-text">
                      <AlertOctagon className="w-3.5 h-3.5 text-danger-text" aria-hidden="true" />
                      Hard Purge (Delete)
                    </span>
                  )}
                </td>

                <td className="py-3 px-4 font-mono text-xs text-text-secondary">
                  {rule.targetStorageTier}
                </td>

                <td className="py-3 px-4">
                  <span className="text-text-secondary text-xs">
                    {rule.autoPurgeSchedule}
                  </span>
                  <span className="text-xs text-text-secondary block">
                    Last Run: {formatTimestamp(rule.lastRunAt)}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border border-border ${
                        rule.isEnabled
                          ? 'bg-success-bg text-success-text'
                          : 'bg-surface text-text-secondary'
                      }`}
                    >
                      {rule.isEnabled ? 'Active' : 'Disabled'}
                    </span>
                    {rule.legalHoldCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-semibold bg-warning-bg text-warning-text border border-border">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        {rule.legalHoldCount} Holds
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onEditRule(rule)}
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-danger-text hover:text-on-danger bg-danger-bg hover:bg-danger border border-border rounded-xl motion-safe:transition-all motion-safe:duration-300 shadow-xs motion-safe:active:scale-[0.97] cursor-pointer"
                  >
                    <span className="p-0.5 rounded-md bg-card text-danger-text motion-safe:group-hover:rotate-45 motion-safe:transition-transform motion-safe:duration-300">
                      <Settings className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span>Configure</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminDataArchiveRetentionPagination
        page={page}
        pageSize={pageSize}
        totalItems={rules.length}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(0);
        }}
        itemLabel="retention rules"
      />
    </div>
  );
}
