// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionMain.tsx
'use client';

/** @file SuperadminDataArchiveRetentionMain.tsx - Orchestrator for Retention Rules, Sweeps, Archive Catalog, and Legal Holds. */

import React from 'react';
import { AlertCircle, Archive, HardDrive, Info, RefreshCw, RotateCcw, Scale, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminDataArchiveRetention } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/hooks/useSuperadminDataArchiveRetention';
import { SuperadminDataArchiveRetentionSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionSkeleton';
import { SuperadminDataArchiveRetentionRulesTable } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRulesTable';
import { SuperadminDataArchiveRetentionArchiveCatalog } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionArchiveCatalog';
import { SuperadminDataArchiveRetentionRuleModal } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRuleModal';
import { SuperadminDataArchiveRetentionConfirmModal, type ArchiveConfirmState } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionConfirmModal';
import SuperadminDataArchiveRetentionSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionSectionBoundary';
import { formatBytes } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

export function SuperadminDataArchiveRetentionMain() {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  const [confirmState, setConfirmState] = React.useState<ArchiveConfirmState | null>(null);
  const {
    overview, overviewError, isRefreshing, refetchAll, rules, isRulesPending, rulesError,
    records, isRecordsPending, recordsError,
    createRule, isCreatingRule, updateRule, isUpdatingRule,
    runSweep, isSweeping,
    unarchiveRecord, isUnarchiving, toggleLegalHold, isTogglingLegalHold,
    selectedRule, ruleModalMode, isRuleModalOpen, openCreateRuleModal, openRuleModal, closeRuleModal,
    filterEntityType, filterTier, setFilterEntityType, setFilterTier, resetFilters,
  } = useSuperadminDataArchiveRetention();

  if (isRulesPending || isRecordsPending) return <SuperadminDataArchiveRetentionSkeleton />;

  if (overviewError || rulesError || recordsError) {
    return (
      <div className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-wrap items-center justify-between gap-3" role="alert">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">{t('error_load')}</span>
        </div>
        <button type="button" onClick={refetchAll} className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg cursor-pointer">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />{t('retry')}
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
            <div className="p-2 rounded-xl bg-info-bg text-info-text border border-border"><Archive className="w-4 h-4" aria-hidden="true" /></div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_archived_records')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.totalArchivedRecords ?? 0}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text border border-border"><HardDrive className="w-4 h-4" aria-hidden="true" /></div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_cold_storage')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{formatBytes(overview?.totalColdStorageBytes ?? 0)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-success-bg text-success-text border border-border"><Scale className="w-4 h-4" aria-hidden="true" /></div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_active_rules')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.activeRetentionRulesCount ?? rules.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-danger-bg text-danger-text border border-border"><ShieldAlert className="w-4 h-4" aria-hidden="true" /></div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_legal_holds')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.activeLegalHoldsCount ?? 0}</p>
            </div>
          </div>
        </div>

        <button type="button" onClick={refetchAll} disabled={isRefreshing} className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary cursor-pointer disabled:opacity-60">
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRefreshing ? t('refreshing') : t('refresh')}</span>
        </button>
      </div>

      {/* Honest runtime banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
        <Info className="w-4 h-4 text-info-text shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('honest_runtime_banner')}</span>
      </div>

      {/* 1. Retention Rules */}
      <SuperadminDataArchiveRetentionSectionBoundary title={t('boundary_rules')}>
        <SuperadminDataArchiveRetentionRulesTable
          rules={rules}
          onCreateRule={openCreateRuleModal}
          onEditRule={openRuleModal}
          onRunSweep={() => runSweep()}
          isSweeping={isSweeping}
        />
      </SuperadminDataArchiveRetentionSectionBoundary>

      {/* 2. Archive Catalog (filter bar always visible) */}
      <SuperadminDataArchiveRetentionSectionBoundary title={t('boundary_catalog')}>
        <SuperadminDataArchiveRetentionArchiveCatalog
          records={records}
          filterEntityType={filterEntityType}
          onFilterEntityTypeChange={setFilterEntityType}
          filterTier={filterTier}
          onFilterTierChange={setFilterTier}
          hasActiveFilters={filterEntityType !== 'ALL' || filterTier !== 'ALL'}
          onResetFilters={resetFilters}
          onRequestUnarchive={(item) => setConfirmState({ kind: 'UNARCHIVE', recordId: item.id, recordLabel: item.recordIdentifier })}
          isUnarchiving={isUnarchiving}
          onRequestToggleHold={(item) => setConfirmState({ kind: item.isLegalHold ? 'HOLD_RELEASE' : 'HOLD_APPLY', recordId: item.id, recordLabel: item.recordIdentifier })}
          isTogglingHold={isTogglingLegalHold}
        />
      </SuperadminDataArchiveRetentionSectionBoundary>

      {/* 3. Create / Edit Rule Modal */}
      <SuperadminDataArchiveRetentionRuleModal
        isOpen={isRuleModalOpen}
        mode={ruleModalMode}
        rule={selectedRule}
        onClose={closeRuleModal}
        onSave={(data) => {
          if (ruleModalMode === 'create') {
            createRule({
              entityType: data.entityType, description: data.description,
              retentionPeriodDays: data.retentionPeriodDays, postRetentionAction: data.postRetentionAction,
              targetStorageTier: data.targetStorageTier, autoPurgeSchedule: data.autoPurgeSchedule,
              isEnabled: data.isEnabled,
            });
          } else if (selectedRule) {
            updateRule({
              ruleId: selectedRule.id, entityType: selectedRule.entityType,
              description: data.description, retentionPeriodDays: data.retentionPeriodDays,
              postRetentionAction: data.postRetentionAction, targetStorageTier: data.targetStorageTier,
              autoPurgeSchedule: data.autoPurgeSchedule, isEnabled: data.isEnabled,
            });
          }
        }}
        isSaving={isCreatingRule || isUpdatingRule}
      />

      {/* 4. Confirm Unarchive / Legal Hold Modal */}
      <SuperadminDataArchiveRetentionConfirmModal
        state={confirmState}
        isBusy={isUnarchiving || isTogglingLegalHold}
        onClose={() => setConfirmState(null)}
        onConfirm={(reason) => {
          if (!confirmState) return;
          if (confirmState.kind === 'UNARCHIVE') unarchiveRecord(confirmState.recordId);
          else toggleLegalHold({ id: confirmState.recordId, legalHold: confirmState.kind === 'HOLD_APPLY', reason });
          setConfirmState(null);
        }}
      />
    </div>
  );
}
