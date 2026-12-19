// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionMain.tsx
'use client';

/**
 * @file SuperadminDataArchiveRetentionMain.tsx
 * @description Main orchestrator for Data Archive Catalog (Feature 7) and Retention Policies (Feature 8).
 */

import React from 'react';
import { useSuperadminDataArchiveRetention } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/hooks/useSuperadminDataArchiveRetention';
import { SuperadminDataArchiveRetentionSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionSkeleton';
import { SuperadminDataArchiveRetentionRulesTable } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRulesTable';
import { SuperadminDataArchiveRetentionArchiveCatalog } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionArchiveCatalog';
import { SuperadminDataArchiveRetentionRuleModal } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRuleModal';
import { SuperadminDataArchiveRetentionEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionEmptyState';
import SuperadminDataArchiveRetentionSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionSectionBoundary';
import { AlertCircle, Archive, HardDrive, RefreshCw, RotateCcw, Scale, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatBytes } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

export function SuperadminDataArchiveRetentionMain() {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  const {
    overview,
    isRefreshing,
    refetchAll,
    rules,
    isRulesPending,
    rulesError,
    records,
    isRecordsPending,
    recordsError,
    updateRule,
    isUpdatingRule,
    unarchiveRecord,
    isUnarchiving,
    toggleLegalHold,
    isTogglingLegalHold,
    selectedRule,
    isRuleModalOpen,
    openRuleModal,
    closeRuleModal,
    filterEntityType,
    filterTier,
    setFilterEntityType,
    setFilterTier,
    resetFilters,
  } = useSuperadminDataArchiveRetention();

  if (isRulesPending || isRecordsPending) {
    return <SuperadminDataArchiveRetentionSkeleton />;
  }

  if (rulesError || recordsError) {
    return (
      <div className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-wrap items-center justify-between gap-3" role="alert">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">
            {t('error_load')}
          </span>
        </div>
        <button
          type="button"
          onClick={refetchAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 0. Overview Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-card">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-info-bg text-info-text border border-border">
              <Archive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_archived_records')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.totalArchivedRecords ?? 0}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text border border-border">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_cold_storage')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{formatBytes(overview?.totalColdStorageBytes ?? 0)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-success-bg text-success-text border border-border">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_active_rules')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.activeRetentionRulesCount ?? rules.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-danger-bg text-danger-text border border-border">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_legal_holds')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.activeLegalHoldsCount ?? 0}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={refetchAll}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRefreshing ? t('refreshing') : t('refresh')}</span>
        </button>
      </div>

      {/* 1. Retention Rules & Auto-Purge Scheduler (Feature 8) */}
      <SuperadminDataArchiveRetentionSectionBoundary title={t('boundary_rules')}>
        <SuperadminDataArchiveRetentionRulesTable
          rules={rules}
          onEditRule={openRuleModal}
        />
      </SuperadminDataArchiveRetentionSectionBoundary>

      {/* 2. Cold Storage Data Archive Catalog (Feature 7) */}
      <SuperadminDataArchiveRetentionSectionBoundary title={t('boundary_catalog')}>
        {records.length === 0 ? (
          <SuperadminDataArchiveRetentionEmptyState onResetFilters={resetFilters} />
        ) : (
          <SuperadminDataArchiveRetentionArchiveCatalog
            records={records}
            filterEntityType={filterEntityType}
            onFilterEntityTypeChange={setFilterEntityType}
            filterTier={filterTier}
            onFilterTierChange={setFilterTier}
            onUnarchive={unarchiveRecord}
            isUnarchiving={isUnarchiving}
            onToggleLegalHold={(id) => {
              const target = records.find((r) => r.id === id);
              toggleLegalHold({
                id,
                legalHold: target ? !target.isLegalHold : true,
                reason: target?.isLegalHold
                  ? 'Statutory legal hold released by Superadmin'
                  : 'Audited statutory hold review',
              });
            }}
            isTogglingHold={isTogglingLegalHold}
          />
        )}
      </SuperadminDataArchiveRetentionSectionBoundary>

      {/* 3. Rule Configuration Modal */}
      <SuperadminDataArchiveRetentionRuleModal
        isOpen={isRuleModalOpen}
        rule={selectedRule}
        onClose={closeRuleModal}
        onSave={(data) =>
          updateRule({
            ...data,
            entityType: selectedRule?.entityType,
            description: selectedRule?.description,
          })
        }
        isSaving={isUpdatingRule}
      />
    </div>
  );
}
