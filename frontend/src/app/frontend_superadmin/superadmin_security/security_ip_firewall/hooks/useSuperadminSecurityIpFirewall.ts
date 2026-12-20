'use client';

// RESPONSIBILITY: TanStack Query server-state hook for security_ip_firewall (300ms search debounce, scoped cache, intent-scoped idempotent mutations).
// FLOW: fetchIpFirewallRules / createIpFirewallRule / deleteIpFirewallRule -> useSuperadminSecurityIpFirewall -> PageClient & OperationsPanels.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createIpFirewallRule,
  deleteIpFirewallRule,
  fetchIpFirewallRules,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import { SUPERADMIN_SECURITY_IP_FIREWALL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.query_keys';
import { useSuperadminSecurityIpFirewallConfirm } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/hooks/useSuperadminSecurityIpFirewallConfirm';
import type {
  IpFirewallActionFilter,
  SuperadminSecurityIpRule,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';
import {
  exportIpFirewallRulesCsv,
  normalizeIpFirewallRules,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/utils/SuperadminSecurityIpFirewallExport';
import { readIpFirewallCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/utils/SuperadminSecurityIpFirewallScope';

export type SuperadminSecurityIpRuleRow = SuperadminSecurityIpRule;

export function useSuperadminSecurityIpFirewall() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const queryClient = useQueryClient();
  const confirmAction = useSuperadminSecurityIpFirewallConfirm();
  const cacheScope = useMemo(() => readIpFirewallCacheScope(), []);
  const createIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const deleteKeysRef = useRef<Map<string, string>>(new Map());

  const [isCreating, setIsCreating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [newIp, setNewIp] = useState('');
  const [newAction, setNewAction] = useState<'ALLOW' | 'BLOCK'>('BLOCK');
  const [newReason, setNewReason] = useState('');
  const [actionFilter, setActionFilterState] = useState<IpFirewallActionFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(10);
  const [deletingIpId, setDeletingIpId] = useState<string | number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const setActionFilter = useCallback((next: IpFirewallActionFilter) => { setActionFilterState(next); setPage(1); }, []);
  const setSearchQuery = useCallback((value: string) => { setSearchInput(value); setPage(1); }, []); const setPageSize = useCallback((nextSize: number) => { setPageSizeState(nextSize); setPage(1); }, []);

  const queryFilters = useMemo(
    () => ({ page, limit: pageSize, action: actionFilter, search: debouncedSearch || undefined }),
    [page, pageSize, actionFilter, debouncedSearch],
  );

  const rulesQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_IP_FIREWALL_QUERY_KEYS.scopedList(cacheScope, queryFilters),
    queryFn: () => fetchIpFirewallRules(queryFilters),
    placeholderData: keepPreviousData,
  });

  const ipRules = useMemo(() => normalizeIpFirewallRules(rulesQuery.data?.items ?? []), [rulesQuery.data?.items]);
  const totalItems = rulesQuery.data?.meta?.total ?? rulesQuery.data?.total ?? ipRules.length;
  const totalRulesCount = rulesQuery.data?.counts?.total ?? rulesQuery.data?.total ?? ipRules.length;
  const blockedCount = rulesQuery.data?.counts?.blocked ?? ipRules.filter((r) => r.type === 'BLOCKED').length;
  const allowedCount = rulesQuery.data?.counts?.allowed ?? ipRules.filter((r) => r.type === 'ALLOWED').length;

  const invalidateRules = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_SECURITY_IP_FIREWALL_QUERY_KEYS.scopedLists(cacheScope) }),
    [cacheScope, queryClient],
  );

  const refetch = useCallback(() => { void rulesQuery.refetch(); }, [rulesQuery]);

  const handleAddIp = useCallback(() => {
    const cidr = newIp.trim();
    if (!cidr) return;
    const reason = newReason.trim() || (newAction === 'ALLOW' ? 'Allowed via SuperAdmin IP Firewall console' : 'Blocked via SuperAdmin IP Firewall console');
    const payload = { cidr, action: newAction, reason };
    const sig = JSON.stringify(payload);
    if (!createIntentRef.current || createIntentRef.current.sig !== sig) {
      createIntentRef.current = { sig, key: createIdempotencyKey() };
    }
    setIsCreating(true);
    void createIpFirewallRule(payload, createIntentRef.current.key)
      .then(() => {
        createIntentRef.current = null;
        setNewIp(''); setNewReason('');
        toast.success(tCopy('COPY.IP_FIREWALL_SAVE_SUCCESS', { cidr, action: newAction }), { id: 'superadmin:security_ip_firewall:create-success' });
        setPage(1);
        return invalidateRules();
      })
      .catch(() => toast.error(tCopy('COPY.IP_FIREWALL_SAVE_ERROR'), { id: 'superadmin:security_ip_firewall:create-error' }))
      .finally(() => setIsCreating(false));
  }, [invalidateRules, newAction, newIp, newReason, tCopy]);

  const handleDeleteIp = useCallback(
    (id: string | number) => {
      const target = ipRules.find((r) => String(r.id) === String(id));
      const label = target ? `${target.ip} (${target.type})` : String(id);
      void confirmAction(tCopy('COPY.IP_FIREWALL_REMOVE_CONFIRM', { label }), { confirmLabel: tCopy('COPY.IP_FIREWALL_REMOVE_LABEL'), destructive: true }).then((confirmed) => {
        if (!confirmed) return;
        const keyId = String(id);
        const key = deleteKeysRef.current.get(keyId) ?? createIdempotencyKey();
        deleteKeysRef.current.set(keyId, key);
        setDeletingIpId(id);
        void deleteIpFirewallRule(id, key)
          .then(() => {
            deleteKeysRef.current.delete(keyId);
            toast.success(tCopy('COPY.IP_FIREWALL_REMOVE_SUCCESS'), { id: 'superadmin:security_ip_firewall:delete-success' });
            return invalidateRules();
          })
          .catch(() => toast.error(tCopy('COPY.IP_FIREWALL_REMOVE_ERROR'), { id: 'superadmin:security_ip_firewall:delete-error' }))
          .finally(() => setDeletingIpId(null));
      });
    },
    [confirmAction, invalidateRules, ipRules, tCopy],
  );

  const handleExportLogs = useCallback(() => {
    if (totalItems === 0 && ipRules.length === 0) {
      toast.info(tCopy('COPY.IP_FIREWALL_EXPORT_EMPTY'), { id: 'superadmin:security_ip_firewall:export-empty' });
      return;
    }
    setIsExporting(true);
    void (totalItems <= ipRules.length
      ? Promise.resolve(ipRules)
      : fetchIpFirewallRules({ page: 1, limit: 100, action: actionFilter, search: debouncedSearch || undefined }).then((p) => normalizeIpFirewallRules(p.items)))
      .then((rows) => { exportIpFirewallRulesCsv(rows); toast.success(tCopy('COPY.IP_FIREWALL_EXPORT_SUCCESS', { count: rows.length }), { id: 'superadmin:security_ip_firewall:export-success' }); })
      .catch(() => toast.error(tCopy('COPY.IP_FIREWALL_EXPORT_ERROR'), { id: 'superadmin:security_ip_firewall:export-error' }))
      .finally(() => setIsExporting(false));
  }, [actionFilter, debouncedSearch, ipRules, tCopy, totalItems]);

  const errorMessage = rulesQuery.error ? 'IP_FIREWALL_LOAD_ERROR' : null;

  return {
    ipRules, loading: rulesQuery.isLoading, isRefreshing: rulesQuery.isFetching && !rulesQuery.isLoading,
    isCreating, isExporting, errorMessage, newIp, setNewIp, newAction, setNewAction, newReason, setNewReason,
    actionFilter, setActionFilter, searchQuery: searchInput, setSearchQuery, page, setPage, pageSize, setPageSize,
    totalItems, totalRulesCount, blockedCount, allowedCount, deletingIpId, handleAddIp, handleDeleteIp, handleExportLogs, refetch,
  };
}
