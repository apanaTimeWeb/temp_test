'use client';

import {
  deleteManagerEnquiriesBulk,
  fetchManagerMembersEnquiries,
  updateManagerEnquiriesEnquiryStatus,
} from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.api';
import { MANAGER_CRM_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.query_keys';
import type { ManagerMembersEnquiriesBoardViewMode } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import type {
  ManagerMembersEnquiriesEnquiry,
  ManagerMembersEnquiriesEnquiryStatus,
  ManagerMembersEnquiriesTenantScope,
} from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import {
  computeEnquiryStats,
  filterManagerEnquiries,
  type ManagerCrmTimeHorizon,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesPipelineHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 enquiries list -> debounced search & filters -> idempotent status mutation. */

export type { ManagerCrmTimeHorizon };

function useManagerEnquiriesEnquiryDebounce(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timeout);
  }, [value, delayMs]);
  return debounced;
}

export function useManagerMembersEnquiries(scope: ManagerMembersEnquiriesTenantScope = {}) {
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const query = useQuery({
    queryKey: MANAGER_CRM_QUERY_KEYS.enquiries(tenantScope),
    queryFn: fetchManagerMembersEnquiries,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const [view, setView] = useState<ManagerMembersEnquiriesBoardViewMode>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ManagerMembersEnquiriesEnquiryStatus | 'All'>('All');
  const [timeHorizon, setTimeHorizon] = useState<ManagerCrmTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkWhatsAppModalOpen, setBulkWhatsAppModalOpen] = useState(false);

  const debouncedSearch = useManagerEnquiriesEnquiryDebounce(search, 300);

  const filtered = useMemo(
    () => filterManagerEnquiries(query.data ?? [], debouncedSearch, statusFilter, timeHorizon, customStartDate, customEndDate),
    [query.data, debouncedSearch, statusFilter, timeHorizon, customStartDate, customEndDate],
  );

  const stats = useMemo(() => computeEnquiryStats(filtered), [filtered]);

  const toggleSelectOne = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const allIds = filtered.map((e) => e.id);
      return allIds.length > 0 && allIds.every((id) => prev.includes(id))
        ? prev.filter((id) => !allIds.includes(id))
        : Array.from(new Set([...prev, ...allIds]));
    });
  };

  const selectByStatus = (status: ManagerMembersEnquiriesEnquiryStatus) => {
    const statusIds = filtered.filter((e) => e.status === status).map((e) => e.id);
    setSelectedIds((prev) =>
      statusIds.length > 0 && statusIds.every((id) => prev.includes(id))
        ? prev.filter((id) => !statusIds.includes(id))
        : Array.from(new Set([...prev, ...statusIds])),
    );
  };

  const selectAllFiltered = () => setSelectedIds(filtered.map((e) => e.id));
  const clearSelection = () => setSelectedIds([]);

  const selectedEnquiries = useMemo(
    () => (query.data ?? []).filter((e) => selectedIds.includes(e.id)),
    [query.data, selectedIds],
  );

  const deleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const key = deleteKeyRef.current ?? createIdempotencyKey();
      deleteKeyRef.current = key;
      return deleteManagerEnquiriesBulk(ids, key);
    },
    onSuccess: async (_data, toDelete) => {
      deleteKeyRef.current = null;
      setSelectedIds((prev) => prev.filter((id) => !toDelete.includes(id)));
      toast.success('Selected enquiries removed.', { id: 'enquiry-delete-success' });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to delete selected enquiries.', {
        id: 'enquiry-delete-error',
      });
    },
  });

  const deleteSelected = (targetIds?: string[]) => {
    const toDelete = targetIds ?? selectedIds;
    if (toDelete.length === 0) return;
    deleteKeyRef.current = createIdempotencyKey();
    void deleteMutation.mutateAsync(toDelete);
  };

  const markLostMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const key = statusKeyRef.current ?? createIdempotencyKey();
      statusKeyRef.current = key;
      return updateManagerEnquiriesEnquiryStatus(id, 'Lost', reason, key);
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to mark enquiry as lost.', {
        id: 'enquiry-lost-error',
      });
    },
  });

  const markEnquiryAsLost = (id: string, reason: string, notes?: string) => {
    const combinedReason = notes ? `${reason} (${notes})` : reason;
    statusKeyRef.current = createIdempotencyKey();
    void markLostMutation.mutateAsync({ id, reason: combinedReason });
  };

  const getCardsByStatus = (status: ManagerMembersEnquiriesEnquiryStatus): ManagerMembersEnquiriesEnquiry[] =>
    filtered.filter((enquiry) => enquiry.status === status);

  return {
    ...query, filtered, view, setView, search, setSearch, statusFilter, setStatusFilter,
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    stats, getCardsByStatus, selectedIds, setSelectedIds, selectedEnquiries,
    bulkWhatsAppModalOpen, setBulkWhatsAppModalOpen, toggleSelectOne, toggleSelectAll,
    selectByStatus, selectAllFiltered, clearSelection, deleteSelected, markEnquiryAsLost,
  };
}
