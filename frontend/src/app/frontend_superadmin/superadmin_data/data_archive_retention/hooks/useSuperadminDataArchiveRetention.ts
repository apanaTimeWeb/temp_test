// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/hooks/useSuperadminDataArchiveRetention.ts
import { useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { superadminDataArchiveRetentionKeys } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.query_keys';
import {
  fetchArchiveOverview, fetchRetentionRules, createRetentionRule, updateRetentionRule,
  runArchivalSweep, fetchArchivedRecords, unarchiveRecord, toggleLegalHold,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api';
import { useSuperadminDataArchiveRetentionStore } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/state/useSuperadminDataArchiveRetentionStore';
import type { CreateRetentionRulePayload, UpdateRetentionRulePayload } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import { readArchiveRetentionCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/SuperadminDataArchiveRetentionScope';
import { formatArchiveRetentionErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/SuperadminDataArchiveRetentionApiHelpers';

type IntentKey = { sig: string; key: string };
const getIntentKey = (ref: React.MutableRefObject<IntentKey | null>, payload: unknown) => {
  const sig = JSON.stringify(payload);
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
};

export function useSuperadminDataArchiveRetention() {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readArchiveRetentionCacheScope(), []);
  const createRuleIntentRef = useRef<IntentKey | null>(null);
  const updateRuleIntentRef = useRef<IntentKey | null>(null);
  const sweepIntentRef = useRef<string | null>(null);
  const legalHoldIntentRef = useRef<IntentKey | null>(null);
  const unarchiveKeysRef = useRef<Map<string, string>>(new Map());
  const {
    selectedRule, ruleModalMode, isRuleModalOpen, filterEntityType, filterTier,
    openCreateRuleModal, openRuleModal, closeRuleModal, setFilterEntityType, setFilterTier, resetFilters,
  } = useSuperadminDataArchiveRetentionStore();

  const overviewKey = superadminDataArchiveRetentionKeys.scopedOverview(cacheScope);
  const rulesKey = superadminDataArchiveRetentionKeys.scopedRules(cacheScope);
  const recordsPrefixKey = superadminDataArchiveRetentionKeys.scopedRecords(cacheScope);

  const overviewQuery = useQuery({ queryKey: overviewKey, queryFn: fetchArchiveOverview, staleTime: 60 * 1000 });
  const rulesQuery = useQuery({ queryKey: rulesKey, queryFn: fetchRetentionRules, staleTime: 30 * 1000 });
  const recordsQuery = useQuery({
    queryKey: superadminDataArchiveRetentionKeys.scopedRecords(cacheScope, { entityType: filterEntityType, storageTier: filterTier }),
    queryFn: () => fetchArchivedRecords({ entityType: filterEntityType, storageTier: filterTier }),
    staleTime: 30 * 1000,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: rulesKey });
    void queryClient.invalidateQueries({ queryKey: overviewKey });
  };

  const createRuleMutation = useMutation({
    mutationFn: (payload: CreateRetentionRulePayload) => createRetentionRule(payload, getIntentKey(createRuleIntentRef, payload)),
    onSuccess: () => {
      createRuleIntentRef.current = null;
      toast.success(t('toast_rule_created'), { id: 'retention-rule-created' });
      closeRuleModal();
      invalidateAll();
    },
    onError: (err) => toast.error(`${t('toast_rule_create_error')}${formatArchiveRetentionErrorTag(err)}`, { id: 'retention-rule-create-error' }),
  });

  const updateRuleMutation = useMutation({
    mutationFn: (payload: UpdateRetentionRulePayload) => updateRetentionRule(payload, getIntentKey(updateRuleIntentRef, payload)),
    onSuccess: () => {
      updateRuleIntentRef.current = null;
      toast.success(t('toast_rule_updated'), { id: 'retention-rule-updated' });
      closeRuleModal();
      invalidateAll();
    },
    onError: (err) => toast.error(`${t('toast_rule_error')}${formatArchiveRetentionErrorTag(err)}`, { id: 'retention-rule-error' }),
  });

  const sweepMutation = useMutation({
    mutationFn: () => {
      if (!sweepIntentRef.current) sweepIntentRef.current = createIdempotencyKey();
      return runArchivalSweep(sweepIntentRef.current);
    },
    onSuccess: (res) => {
      sweepIntentRef.current = null;
      toast.success(t('toast_sweep_ok', { rules: res.scannedRules, eligible: res.archivedRecords }), { id: 'retention-sweep-ok' });
      invalidateAll();
    },
    onError: (err) => toast.error(`${t('toast_sweep_err')}${formatArchiveRetentionErrorTag(err)}`, { id: 'retention-sweep-err' }),
  });

  const unarchiveMutation = useMutation({
    mutationFn: async (id: string) => {
      let key = unarchiveKeysRef.current.get(id);
      if (!key) { key = createIdempotencyKey(); unarchiveKeysRef.current.set(id, key); }
      const res = await unarchiveRecord(id, key);
      unarchiveKeysRef.current.delete(id);
      return res;
    },
    onSuccess: () => {
      toast.success(t('toast_unarchive_success'), { id: 'record-unarchive-success' });
      void queryClient.invalidateQueries({ queryKey: recordsPrefixKey });
      void queryClient.invalidateQueries({ queryKey: overviewKey });
    },
    onError: (err) => toast.error(`${t('toast_unarchive_error')}${formatArchiveRetentionErrorTag(err)}`, { id: 'record-unarchive-error' }),
  });

  const legalHoldMutation = useMutation({
    mutationFn: (args: { id: string; reason: string; legalHold?: boolean }) =>
      toggleLegalHold(args.id, args.reason, args.legalHold, getIntentKey(legalHoldIntentRef, args)),
    onSuccess: (res) => {
      legalHoldIntentRef.current = null;
      toast.success(res.isLegalHold ? t('toast_hold_applied') : t('toast_hold_released'), { id: 'legal-hold-success' });
      void queryClient.invalidateQueries({ queryKey: recordsPrefixKey });
      invalidateAll();
    },
    onError: (err) => toast.error(`${t('toast_hold_error')}${formatArchiveRetentionErrorTag(err)}`, { id: 'legal-hold-error' }),
  });

  return {
    overview: overviewQuery.data, isOverviewPending: overviewQuery.isPending, overviewError: overviewQuery.error,
    isRefreshing: overviewQuery.isFetching || rulesQuery.isFetching || recordsQuery.isFetching,
    refetchAll: () => { void Promise.all([overviewQuery.refetch(), rulesQuery.refetch(), recordsQuery.refetch()]); },
    rules: rulesQuery.data ?? [], isRulesPending: rulesQuery.isPending, rulesError: rulesQuery.error,
    records: recordsQuery.data ?? [], isRecordsPending: recordsQuery.isPending, recordsError: recordsQuery.error,
    createRule: createRuleMutation.mutate, isCreatingRule: createRuleMutation.isPending,
    updateRule: updateRuleMutation.mutate, isUpdatingRule: updateRuleMutation.isPending,
    runSweep: sweepMutation.mutate, isSweeping: sweepMutation.isPending,
    unarchiveRecord: unarchiveMutation.mutate, isUnarchiving: unarchiveMutation.isPending,
    toggleLegalHold: legalHoldMutation.mutate, isTogglingLegalHold: legalHoldMutation.isPending,
    selectedRule, ruleModalMode, isRuleModalOpen, filterEntityType, filterTier,
    openCreateRuleModal, openRuleModal, closeRuleModal, setFilterEntityType, setFilterTier, resetFilters,
  };
}
