// hooks/useSuperadminDataBackupOperations.ts
import { useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/api/superadmin_data_backup_operations.query_keys';
import {
  fetchSuperadminBackupSchedules, fetchSuperadminBackupLibraries, createSuperadminBackupSchedule,
  updateSuperadminBackupSchedule, deleteSuperadminBackupSchedule, toggleSuperadminBackupScheduleStatus,
  triggerSuperadminFullPlatformBackup,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/api/superadmin_data_backup_operations.api';
import { useSuperadminDataBackupOperationsStore } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/state/useSuperadminDataBackupOperationsStore';
import type { SuperadminBackupScheduleFormValues, SuperadminFullPlatformBackupFormValues } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import { readBackupOperationsCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/SuperadminDataBackupOperationsScope';
import { BackupOperationsRequestError, formatBackupOperationsErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/SuperadminDataBackupOperationsError';

type IntentKey = { sig: string; key: string };

function getOrCreateIntentKey(ref: React.MutableRefObject<IntentKey | null>, payload: unknown): string {
  const sig = JSON.stringify(payload);
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useSuperadminDataBackupOperations() {
  const t = useTranslations('SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readBackupOperationsCacheScope(), []);
  const createIntentRef = useRef<IntentKey | null>(null);
  const updateIntentRef = useRef<IntentKey | null>(null);
  const fullBackupIntentRef = useRef<IntentKey | null>(null);
  const toggleKeysRef = useRef<Map<string, string>>(new Map());
  const {
    isCreateScheduleModalOpen, isFullBackupModalOpen, selectedScheduleForEdit, searchFilter,
    openCreateScheduleModal, closeCreateScheduleModal, openFullBackupModal, closeFullBackupModal, setSearchFilter,
  } = useSuperadminDataBackupOperationsStore();

  const schedulesKey = SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedSchedules(cacheScope);
  const schedulesQuery = useQuery({
    queryKey: schedulesKey,
    queryFn: async () => { const res = await fetchSuperadminBackupSchedules(); if (!res.success) throw new Error('LOAD_FAILED'); return res.data; },
    staleTime: 30000,
  });
  const librariesQuery = useQuery({
    queryKey: [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedAll(cacheScope), 'libraries'],
    queryFn: async () => { const res = await fetchSuperadminBackupLibraries(); return res.success ? res.data : []; },
    staleTime: 60000,
  });
  const createScheduleMutation = useMutation({
    mutationFn: async (values: SuperadminBackupScheduleFormValues) => {
      const res = await createSuperadminBackupSchedule(values, getOrCreateIntentKey(createIntentRef, values));
      if (!res.success) throw new BackupOperationsRequestError('CREATE_FAILED', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => { createIntentRef.current = null; void queryClient.invalidateQueries({ queryKey: schedulesKey }); toast.success(t('toast_create_ok'), { id: 'create-schedule-ok' }); closeCreateScheduleModal(); },
    onError: (err) => toast.error(`${t('toast_create_err')}${formatBackupOperationsErrorTag(err)}`, { id: 'create-schedule-err' }),
  });
  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: SuperadminBackupScheduleFormValues }) => {
      const res = await updateSuperadminBackupSchedule(id, values, getOrCreateIntentKey(updateIntentRef, { id, values }));
      if (!res.success) throw new BackupOperationsRequestError('UPDATE_FAILED', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => { updateIntentRef.current = null; void queryClient.invalidateQueries({ queryKey: schedulesKey }); toast.success(t('toast_update_ok'), { id: 'update-schedule-ok' }); closeCreateScheduleModal(); },
    onError: (err) => toast.error(`${t('toast_update_err')}${formatBackupOperationsErrorTag(err)}`, { id: 'update-schedule-err' }),
  });
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const mapKey = `${id}:${String(isActive)}`;
      const key = toggleKeysRef.current.get(mapKey) ?? createIdempotencyKey();
      toggleKeysRef.current.set(mapKey, key);
      const res = await toggleSuperadminBackupScheduleStatus(id, isActive, key);
      if (!res.success) throw new BackupOperationsRequestError('TOGGLE_FAILED', res.statusCode, res.errorCode);
      toggleKeysRef.current.delete(mapKey);
      return res;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: schedulesKey }); toast.success(t('toast_toggle_ok'), { id: 'toggle-status-ok' }); },
    onError: (err) => toast.error(`${t('toast_toggle_err')}${formatBackupOperationsErrorTag(err)}`, { id: 'toggle-status-err' }),
  });
  const deleteScheduleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteSuperadminBackupSchedule(id, createIdempotencyKey());
      if (!res.success) throw new BackupOperationsRequestError('DELETE_FAILED', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: schedulesKey }); toast.success(t('toast_delete_ok'), { id: 'delete-schedule-ok' }); },
    onError: (err) => toast.error(`${t('toast_delete_err')}${formatBackupOperationsErrorTag(err)}`, { id: 'delete-schedule-err' }),
  });
  const fullBackupMutation = useMutation({
    mutationFn: async (values: SuperadminFullPlatformBackupFormValues) => {
      const res = await triggerSuperadminFullPlatformBackup(values, getOrCreateIntentKey(fullBackupIntentRef, values));
      if (!res.success) throw new BackupOperationsRequestError('BACKUP_FAILED', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => {
      fullBackupIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedAll(cacheScope) });
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey.some((p) => typeof p === 'string' && /data_overview|data_restore_operations|data-overview|restore-operations/i.test(p)) });
      toast.success(t('toast_backup_ok'), { id: 'full-backup-ok' });
      closeFullBackupModal();
    },
    onError: (err) => toast.error(`${t('toast_backup_err')}${formatBackupOperationsErrorTag(err)}`, { id: 'full-backup-err' }),
  });

  const filteredSchedules = (schedulesQuery.data || []).filter(
    (s) => !searchFilter.trim() || s.name.toLowerCase().includes(searchFilter.toLowerCase()),
  );

  return {
    schedules: filteredSchedules, libraries: librariesQuery.data ?? [], isLoading: schedulesQuery.isPending, isFetching: schedulesQuery.isFetching,
    isError: schedulesQuery.isError, errorMessage: schedulesQuery.isError ? t('error_title') : undefined,
    refetch: () => { void schedulesQuery.refetch(); },
    searchFilter, setSearchFilter, isCreateScheduleModalOpen, isFullBackupModalOpen, selectedScheduleForEdit,
    openCreateScheduleModal, closeCreateScheduleModal, openFullBackupModal, closeFullBackupModal,
    createSchedule: createScheduleMutation.mutate, isCreatingSchedule: createScheduleMutation.isPending,
    updateSchedule: (id: string, values: SuperadminBackupScheduleFormValues) => updateScheduleMutation.mutate({ id, values }),
    isUpdatingSchedule: updateScheduleMutation.isPending,
    deleteSchedule: deleteScheduleMutation.mutateAsync, isDeletingSchedule: deleteScheduleMutation.isPending,
    toggleSchedule: (id: string, isActive: boolean) => toggleStatusMutation.mutate({ id, isActive }),
    triggerFullPlatformBackup: fullBackupMutation.mutate, isSubmittingFullBackup: fullBackupMutation.isPending,
  };
}
