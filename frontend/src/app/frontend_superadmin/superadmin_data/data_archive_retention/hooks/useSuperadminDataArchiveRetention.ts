// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/hooks/useSuperadminDataArchiveRetention.ts
/**
 * @file useSuperadminDataArchiveRetention.ts
 * @description Hook managing data queries and mutations for Retention Policies (Feature 8)
 * and Data Archive Catalog (Feature 7).
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { superadminDataArchiveRetentionKeys } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.query_keys';
import {
  fetchArchiveOverview,
  fetchRetentionRules,
  updateRetentionRule,
  fetchArchivedRecords,
  unarchiveRecord,
  toggleLegalHold,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api';
import { useSuperadminDataArchiveRetentionStore } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/state/useSuperadminDataArchiveRetentionStore';
import type { UpdateRetentionRulePayload } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';

export function useSuperadminDataArchiveRetention() {
  const queryClient = useQueryClient();
  const {
    selectedRule,
    isRuleModalOpen,
    filterEntityType,
    filterTier,
    openRuleModal,
    closeRuleModal,
    setFilterEntityType,
    setFilterTier,
    resetFilters,
  } = useSuperadminDataArchiveRetentionStore();

  const overviewQuery = useQuery({
    queryKey: superadminDataArchiveRetentionKeys.overview(),
    queryFn: fetchArchiveOverview,
    staleTime: 60 * 1000,
  });

  const rulesQuery = useQuery({
    queryKey: superadminDataArchiveRetentionKeys.rules(),
    queryFn: fetchRetentionRules,
    staleTime: 30 * 1000,
  });

  const recordsQuery = useQuery({
    queryKey: superadminDataArchiveRetentionKeys.records({ entityType: filterEntityType, storageTier: filterTier }),
    queryFn: () => fetchArchivedRecords({ entityType: filterEntityType, storageTier: filterTier }),
    staleTime: 30 * 1000,
  });

  const updateRuleMutation = useMutation({
    mutationFn: (payload: UpdateRetentionRulePayload) => updateRetentionRule(payload),
    onSuccess: () => {
      toast.success('Retention rule policy updated in PostgreSQL', { id: 'retention-rule-updated' });
      closeRuleModal();
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.rules() });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.overview() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update retention rule', { id: 'retention-rule-error' });
    },
  });

  const unarchiveMutation = useMutation({
    mutationFn: (id: string) => unarchiveRecord(id),
    onSuccess: () => {
      toast.success('Record queued for unarchive restoration', { id: 'record-unarchive-success' });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.records() });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.overview() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to unarchive record', { id: 'record-unarchive-error' });
    },
  });

  const legalHoldMutation = useMutation({
    mutationFn: ({ id, reason, legalHold }: { id: string; reason: string; legalHold?: boolean }) =>
      toggleLegalHold(id, reason, legalHold),
    onSuccess: (res) => {
      toast.success(res.isLegalHold ? 'Statutory legal hold applied' : 'Statutory legal hold released', { id: 'legal-hold-success' });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.records() });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.overview() });
      queryClient.invalidateQueries({ queryKey: superadminDataArchiveRetentionKeys.rules() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle legal hold', { id: 'legal-hold-error' });
    },
  });

  const refetchAll = () => {
    void Promise.all([overviewQuery.refetch(), rulesQuery.refetch(), recordsQuery.refetch()]);
  };

  return {
    overview: overviewQuery.data,
    isOverviewPending: overviewQuery.isPending,
    overviewError: overviewQuery.error,
    isRefreshing: overviewQuery.isFetching || rulesQuery.isFetching || recordsQuery.isFetching,
    refetchAll,

    rules: rulesQuery.data ?? [],
    isRulesPending: rulesQuery.isPending,
    rulesError: rulesQuery.error,

    records: recordsQuery.data ?? [],
    isRecordsPending: recordsQuery.isPending,
    recordsError: recordsQuery.error,

    updateRule: updateRuleMutation.mutate,
    isUpdatingRule: updateRuleMutation.isPending,
    updateRuleError: updateRuleMutation.error,

    unarchiveRecord: unarchiveMutation.mutate,
    isUnarchiving: unarchiveMutation.isPending,

    toggleLegalHold: legalHoldMutation.mutate,
    isTogglingLegalHold: legalHoldMutation.isPending,

    // Store state & controls
    selectedRule,
    isRuleModalOpen,
    filterEntityType,
    filterTier,
    openRuleModal,
    closeRuleModal,
    setFilterEntityType,
    setFilterTier,
    resetFilters,
  };
}
