'use client';
// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRulesTable.tsx
/** @file SuperadminDataArchiveRetentionRulesTable.tsx - Retention rules table with Create, Sweep, and accurate LEGAL_HOLD badge. */
import React from 'react';
import { useTranslations } from 'next-intl';
import { Clock, ShieldAlert, Settings, HardDrive, AlertOctagon, Plus, Play } from 'lucide-react';
import SuperadminDataArchiveRetentionPagination from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionPagination';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import { formatDaysToYearsOrDays, formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

interface RulesTableProps {
  rules: RetentionRuleRecord[];
  onCreateRule: () => void;
  onEditRule: (rule: RetentionRuleRecord) => void;
  onRunSweep: () => void;
  isSweeping: boolean;
}

export function SuperadminDataArchiveRetentionRulesTable({
  rules, onCreateRule, onEditRule, onRunSweep, isSweeping,
}: RulesTableProps) {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const totalPages = Math.max(1, Math.ceil(rules.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedRules = React.useMemo(() => rules.slice(safePage * pageSize, (safePage + 1) * pageSize), [rules, safePage, pageSize]);

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('rules_title')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('rules_subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRunSweep}
            disabled={isSweeping || rules.length === 0}
            className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSweeping ? t('rules_sweeping') : t('rules_sweep_btn')}</span>
          </button>
          <button
            type="button"
            onClick={onCreateRule}
            className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover rounded-xl shadow-card motion-safe:transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('rules_create_btn')}</span>
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">{t('col_entity')}</th>
              <th scope="col" className="py-3 px-4">{t('col_duration')}</th>
              <th scope="col" className="py-3 px-4">{t('col_post_action')}</th>
              <th scope="col" className="py-3 px-4">{t('col_tier')}</th>
              <th scope="col" className="py-3 px-4">{t('col_schedule')}</th>
              <th scope="col" className="py-3 px-4">{t('col_status')}</th>
              <th scope="col" className="py-3 px-4 text-right">{t('col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {paginatedRules.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 px-4 text-center text-text-secondary">{t('rules_empty')}</td>
              </tr>
            ) : paginatedRules.map((rule) => (
              <tr key={rule.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-text-primary text-xs">{t(`entity_${rule.entityType}`)}</span>
                      <span className="text-xs text-text-secondary block font-mono">{rule.entityType}</span>
                      <span className="text-xs text-text-secondary block max-w-xs truncate">{rule.description}</span>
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
                      <HardDrive className="w-3.5 h-3.5 text-info-text" aria-hidden="true" />{t('badge_archive')}
                    </span>
                  ) : rule.postRetentionAction === 'LEGAL_HOLD' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-warning-text">
                      <ShieldAlert className="w-3.5 h-3.5 text-warning-text" aria-hidden="true" />{t('badge_legal_hold')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-danger-text">
                      <AlertOctagon className="w-3.5 h-3.5 text-danger-text" aria-hidden="true" />{t('badge_hard_purge')}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 font-mono text-xs text-text-secondary">{rule.targetStorageTier}</td>
                <td className="py-3 px-4">
                  <span className="text-text-secondary text-xs">{rule.autoPurgeSchedule}</span>
                  <span className="text-xs text-text-secondary block">{t('rules_last_run', { time: formatTimestamp(rule.lastRunAt) })}</span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border border-border ${rule.isEnabled ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                      {rule.isEnabled ? t('status_active') : t('status_disabled')}
                    </span>
                    {rule.legalHoldCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-semibold bg-warning-bg text-warning-text border border-border">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />{t('holds_count', { count: rule.legalHoldCount })}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onEditRule(rule)}
                    className="min-h-11 group inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('action_configure')}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminDataArchiveRetentionPagination
        page={safePage}
        pageSize={pageSize}
        totalItems={rules.length}
        onPageChange={setPage}
        onPageSizeChange={(next) => { setPageSize(next); setPage(0); }}
      />
    </div>
  );
}
