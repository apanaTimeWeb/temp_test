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
import { AlertCircle, RotateCcw } from 'lucide-react';

export function SuperadminDataArchiveRetentionMain() {
  const {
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
    const errorMsg = rulesError?.message || recordsError?.message;
    return (
      <div className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-wrap items-center justify-between gap-3" role="alert">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" />
          <span className="text-xs font-medium">
            Failed to load retention rules or archive records: {errorMsg}
          </span>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Retention Rules & Auto-Purge Scheduler (Feature 8) */}
      <SuperadminDataArchiveRetentionRulesTable
        rules={rules}
        onEditRule={openRuleModal}
      />

      {/* 2. Cold Storage Data Archive Catalog (Feature 7) */}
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
          onToggleLegalHold={(id) => toggleLegalHold({ id, reason: 'Audited statutory hold review' })}
          isTogglingHold={isTogglingLegalHold}
        />
      )}

      {/* 3. Rule Configuration Modal */}
      <SuperadminDataArchiveRetentionRuleModal
        isOpen={isRuleModalOpen}
        rule={selectedRule}
        onClose={closeRuleModal}
        onSave={(data) => updateRule(data)}
        isSaving={isUpdatingRule}
      />
    </div>
  );
}
