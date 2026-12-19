// hooks/useSuperadminDataBackupOperations.ts
import { useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/api/superadmin_data_backup_operations.query_keys';
import {
  fetchSuperadminBackupSchedules,
  createSuperadminBackupSchedule,
  updateSuperadminBackupSchedule,
  toggleSuperadminBackupScheduleStatus,
  triggerSuperadminFullPlatformBackup,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/api/superadmin_data_backup_operations.api';
import { useSuperadminDataBackupOperationsStore } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/state/useSuperadminDataBackupOperationsStore';
import type {
  SuperadminBackupScheduleFormValues,
  SuperadminFullPlatformBackupFormValues,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import { readBackupOperationsCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/SuperadminDataBackupOperationsScope';

type IntentKey = { sig: string; key: string };

function getOrCreateIntentKey(ref: React.MutableRefObject<IntentKey | null>, payload: unknown): string {
  const sig = JSON.stringify(payload);
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useSuperadminDataBackupOperations() {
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
    queryFn: async () => {
      const res = await fetchSuperadminBackupSchedules();
      if (!res.success) throw new Error(res.message);
      return res.data;
    },
    staleTime: 30000,
  });

  const createScheduleMutation = useMutation({
    mutationFn: async (values: SuperadminBackupScheduleFormValues) => {
      const res = await createSuperadminBackupSchedule(values, getOrCreateIntentKey(createIntentRef, values));
      if (!res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: (data) => {
      createIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: schedulesKey });
      toast.success(data.message || 'Backup policy schedule created successfully!', { id: 'create-schedule-ok' });
      closeCreateScheduleModal();
    },
    onError: () => toast.error('Failed to create backup policy schedule', { id: 'create-schedule-err' }),
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: SuperadminBackupScheduleFormValues }) => {
      const res = await updateSuperadminBackupSchedule(id, values, getOrCreateIntentKey(updateIntentRef, { id, values }));
      if (!res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: (data) => {
      updateIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: schedulesKey });
      toast.success(data.message || 'Backup policy schedule updated successfully!', { id: 'update-schedule-ok' });
      closeCreateScheduleModal();
    },
    onError: () => toast.error('Failed to update backup policy schedule', { id: 'update-schedule-err' }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const mapKey = `${id}:${String(isActive)}`;
      let key = toggleKeysRef.current.get(mapKey);
      if (!key) { key = createIdempotencyKey(); toggleKeysRef.current.set(mapKey, key); }
      const res = await toggleSuperadminBackupScheduleStatus(id, isActive, key);
      if (!res.success) throw new Error(res.message);
      toggleKeysRef.current.delete(mapKey);
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: schedulesKey });
      toast.success('Backup schedule status updated!', { id: 'toggle-status-ok' });
    },
    onError: () => toast.error('Failed to update schedule status', { id: 'toggle-status-err' }),
  });

  const fullBackupMutation = useMutation({
    mutationFn: async (values: SuperadminFullPlatformBackupFormValues) => {
      const res = await triggerSuperadminFullPlatformBackup(values, getOrCreateIntentKey(fullBackupIntentRef, values));
      if (!res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: (data) => {
      fullBackupIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedAll(cacheScope) });
      toast.success(data.message || 'Full Platform Backup snapshot initiated!', { id: 'full-backup-ok' });
      closeFullBackupModal();
    },
    onError: () => toast.error('Failed to trigger full platform backup', { id: 'full-backup-err' }),
  });

  const filteredSchedules = (schedulesQuery.data || []).filter(
    (s) => !searchFilter.trim() || s.name.toLowerCase().includes(searchFilter.toLowerCase()),
  );

  return {
    schedules: filteredSchedules, isLoading: schedulesQuery.isPending, isFetching: schedulesQuery.isFetching,
    isError: schedulesQuery.isError, errorMessage: schedulesQuery.error?.message,
    refetch: () => { void schedulesQuery.refetch(); },
    searchFilter, setSearchFilter, isCreateScheduleModalOpen, isFullBackupModalOpen, selectedScheduleForEdit,
    openCreateScheduleModal, closeCreateScheduleModal, openFullBackupModal, closeFullBackupModal,
    createSchedule: createScheduleMutation.mutate, isCreatingSchedule: createScheduleMutation.isPending,
    updateSchedule: (id: string, values: SuperadminBackupScheduleFormValues) => updateScheduleMutation.mutate({ id, values }),
    isUpdatingSchedule: updateScheduleMutation.isPending,
    toggleSchedule: (id: string, isActive: boolean) => toggleStatusMutation.mutate({ id, isActive }),
    triggerFullPlatformBackup: fullBackupMutation.mutate, isSubmittingFullBackup: fullBackupMutation.isPending,
  };
}
