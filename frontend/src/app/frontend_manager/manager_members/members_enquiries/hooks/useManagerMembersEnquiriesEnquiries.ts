'use client';

import {
  deleteManagerEnquiriesBulk,
  fetchManagerMembersEnquiriesPage,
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
  extractEnquiriesErrorMeta,
  nextEnquiriesIdempotencyKey,
  resolveEnquiriesErrorKey,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import {
  computeEnquiryStats,
  filterManagerEnquiries,
  resolveEnquiryHorizonDateRange,
  type ManagerCrmTimeHorizon,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesPipelineHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: Tenant scope -> TanStack Query v5 enquiries list -> debounced search & filters -> retry-safe mutations. */
export type { ManagerCrmTimeHorizon };

const EMPTY_ENQUIRIES: ManagerMembersEnquiriesEnquiry[] = [];

function useDebounce(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const t = window.setTimeout(() => setDebounced(value), delayMs); return () => window.clearTimeout(t); }, [value, delayMs]);
  return debounced;
}

const DEFAULT_ENQUIRIES_LIMIT = 25;
const UI_TO_BACKEND_STATUS: Record<string, string> = {
  New: 'NEW', Interested: 'FOLLOW_UP', Visited: 'VISITED', Converted: 'CONVERTED', Lost: 'LOST',
};

export function useManagerMembersEnquiries(scope: ManagerMembersEnquiriesTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const [view, setView] = useState<ManagerMembersEnquiriesBoardViewMode>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ManagerMembersEnquiriesEnquiryStatus | 'All'>('All');
  const [timeHorizon, setTimeHorizon] = useState<ManagerCrmTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkWhatsAppModalOpen, setBulkWhatsAppModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_ENQUIRIES_LIMIT);

  const debouncedSearch = useDebounce(search, 300);
  useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter, timeHorizon, customStartDate, customEndDate]);
  const horizonRange = useMemo(() => resolveEnquiryHorizonDateRange(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);
  const invalidCustomRange = Boolean(timeHorizon === 'custom' && customStartDate && customEndDate && customStartDate > customEndDate);
  const listParams = useMemo(() => ({ page, limit, ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}), ...(statusFilter !== 'All' ? { status: UI_TO_BACKEND_STATUS[statusFilter] ?? statusFilter.toUpperCase() } : {}), ...(!invalidCustomRange ? horizonRange : {}) }), [page, limit, debouncedSearch, statusFilter, invalidCustomRange, horizonRange]);
  const query = useQuery({ queryKey: [...MANAGER_CRM_QUERY_KEYS.enquiries(tenantScope), listParams] as const, queryFn: () => fetchManagerMembersEnquiriesPage(listParams), enabled: !invalidCustomRange, staleTime: 30_000 });
  const rows = invalidCustomRange ? EMPTY_ENQUIRIES : (query.data?.items ?? EMPTY_ENQUIRIES);
  const meta = invalidCustomRange ? { total: 0, page, limit, totalPages: 0 } : (query.data?.meta ?? { total: rows.length, page, limit, totalPages: Math.max(0, Math.ceil(rows.length / limit)) });
  const filtered = useMemo(() => filterManagerEnquiries(rows, debouncedSearch, statusFilter, timeHorizon, customStartDate, customEndDate), [rows, debouncedSearch, statusFilter, timeHorizon, customStartDate, customEndDate]);
  const stats = useMemo(() => computeEnquiryStats(filtered), [filtered]);
  const selectedEnquiries = useMemo(() => rows.filter((e) => selectedIds.includes(e.id)), [rows, selectedIds]);

  const toggleSelectOne = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  const toggleSelectAll = () => setSelectedIds((prev) => {
    const allIds = filtered.map((e) => e.id);
    return allIds.length > 0 && allIds.every((id) => prev.includes(id)) ? prev.filter((id) => !allIds.includes(id)) : Array.from(new Set([...prev, ...allIds]));
  });
  const selectByStatus = (status: ManagerMembersEnquiriesEnquiryStatus) => setSelectedIds((prev) => {
    const ids = filtered.filter((e) => e.status === status).map((e) => e.id);
    return ids.length > 0 && ids.every((id) => prev.includes(id)) ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]));
  });

  const deleteMutation = useMutation({
    mutationFn: (ids: string[]) => deleteManagerEnquiriesBulk(ids, nextEnquiriesIdempotencyKey(deleteKeyRef, JSON.stringify([...ids].sort()), createIdempotencyKey)),
    onSuccess: async (_data, toDelete) => {
      deleteKeyRef.current = null;
      setSelectedIds((prev) => prev.filter((id) => !toDelete.includes(id)));
      toast.success('Selected enquiries removed.', { id: 'enquiry-delete-success' });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const meta = extractEnquiriesErrorMeta(err);
      logger.warn('Bulk delete enquiries failed', { isErrorInstance: err instanceof Error, ...meta });
      toast.error(tErrors(resolveEnquiriesErrorKey(meta.statusCode, meta.errorCode, 'DELETE_FAILED')), { id: 'enquiry-delete-error' });
    },
  });

  const markLostMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      updateManagerEnquiriesEnquiryStatus(id, 'Lost', reason, nextEnquiriesIdempotencyKey(statusKeyRef, JSON.stringify({ id, reason }), createIdempotencyKey)),
    onSuccess: async () => { statusKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) }); },
    onError: (err) => {
      const meta = extractEnquiriesErrorMeta(err);
      logger.warn('Mark enquiry as lost failed', { isErrorInstance: err instanceof Error, ...meta });
      toast.error(tErrors(resolveEnquiriesErrorKey(meta.statusCode, meta.errorCode, 'UPDATE_FAILED')), { id: 'enquiry-lost-error' });
    },
  });

  return {
    ...query, filtered, page, limit, setPage, setLimit, total: meta.total, totalPages: meta.totalPages,
    view, setView, search, setSearch, statusFilter, setStatusFilter,
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate, stats,
    getCardsByStatus: (status: ManagerMembersEnquiriesEnquiryStatus): ManagerMembersEnquiriesEnquiry[] => filtered.filter((e) => e.status === status),
    selectedIds, setSelectedIds, selectedEnquiries, bulkWhatsAppModalOpen, setBulkWhatsAppModalOpen,
    toggleSelectOne, toggleSelectAll, selectByStatus,
    selectAllFiltered: () => setSelectedIds(filtered.map((e) => e.id)),
    clearSelection: () => setSelectedIds([]),
    deleteSelected: (targetIds?: string[]) => {
      const toDelete = targetIds ?? selectedIds;
      if (toDelete.length > 0) {
        void (async () => {
          try {
            await deleteMutation.mutateAsync(toDelete);
          } catch {
            // Error toast handled in deleteMutation.onError
          }
        })();
      }
    },
    markEnquiryAsLost: async (id: string, reason: string, notes?: string): Promise<boolean> => {
      return markLostMutation
        .mutateAsync({ id, reason: notes ? `${reason} (${notes})` : reason })
        .then(() => true)
        .catch(() => false);
    },
  };
}
