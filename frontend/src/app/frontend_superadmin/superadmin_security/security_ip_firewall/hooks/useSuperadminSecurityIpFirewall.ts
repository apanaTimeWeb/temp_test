'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createIpFirewallRule,
  deleteIpFirewallRule,
  fetchIpFirewallRules,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import { useSuperadminSecurityIpFirewallConfirm } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/hooks/useSuperadminSecurityIpFirewallConfirm';
import type {
  IpFirewallActionFilter,
  SuperadminSecurityIpRule,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';
import {
  exportIpFirewallRulesCsv,
  normalizeIpFirewallRules,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/utils/SuperadminSecurityIpFirewallExport';

export type SuperadminSecurityIpRuleRow = SuperadminSecurityIpRule;

/**
 * Owns live IP firewall data loading, server-side filtering & pagination,
 * CIDR rule creation with idempotency keys, confirmed deletion, and derived KPI counters.
 */
export function useSuperadminSecurityIpFirewall() {
  const confirmAction = useSuperadminSecurityIpFirewallConfirm();
  const [ipRules, setIpRules] = useState<SuperadminSecurityIpRuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newIp, setNewIp] = useState('');
  const [newAction, setNewAction] = useState<'ALLOW' | 'BLOCK'>('BLOCK');
  const [newReason, setNewReason] = useState('');
  const [actionFilter, setActionFilterState] = useState<IpFirewallActionFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalRulesCount, setTotalRulesCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);
  const [allowedCount, setAllowedCount] = useState(0);
  const [deletingIpId, setDeletingIpId] = useState<string | number | null>(null);
  const createKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const setActionFilter = useCallback((next: IpFirewallActionFilter) => {
    setActionFilterState(next);
    setPage(1);
  }, []);

  const setSearchQuery = useCallback((value: string) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPage(1);
  }, []);

  const loadRules = useCallback(
    async (backgroundRefresh = false, signal?: { active: boolean }) => {
      if (backgroundRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      try {
        const payload = await fetchIpFirewallRules({
          page,
          limit: pageSize,
          action: actionFilter,
          search: debouncedSearch || undefined,
        });
        const normalized = normalizeIpFirewallRules(payload.items);
        if (!signal || signal.active) {
          setIpRules(normalized);
          setTotalItems(payload.meta?.total ?? payload.total ?? normalized.length);
          if (payload.counts) {
            setTotalRulesCount(payload.counts.total);
            setBlockedCount(payload.counts.blocked);
            setAllowedCount(payload.counts.allowed);
          } else {
            setTotalRulesCount(payload.total ?? normalized.length);
            setBlockedCount(normalized.filter((r) => r.type === 'BLOCKED').length);
            setAllowedCount(normalized.filter((r) => r.type === 'ALLOWED').length);
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load IP firewall rules';
        if (!signal || signal.active) {
          setErrorMessage(msg);
        }
        toast.error(msg, { id: 'superadmin:security_ip_firewall:load-error' });
      } finally {
        if (!signal || signal.active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [actionFilter, debouncedSearch, page, pageSize],
  );

  useEffect(() => {
    const signal = { active: true };
    void loadRules(false, signal);
    return () => {
      signal.active = false;
    };
  }, [loadRules]);

  const refetch = useCallback(() => {
    void loadRules(true);
  }, [loadRules]);

  const handleAddIp = useCallback(() => {
    const cidr = newIp.trim();
    if (!cidr) return;
    const reason =
      newReason.trim() ||
      (newAction === 'ALLOW'
        ? 'Allowed via SuperAdmin IP Firewall console'
        : 'Blocked via SuperAdmin IP Firewall console');
    const key = createKeyRef.current ?? createIdempotencyKey();
    createKeyRef.current = key;
    setIsCreating(true);
    void createIpFirewallRule({ cidr, action: newAction, reason }, key)
      .then(() => {
        createKeyRef.current = null;
        setNewIp('');
        setNewReason('');
        toast.success(`IP rule "${cidr}" (${newAction}) saved.`, {
          id: 'superadmin:security_ip_firewall:create-success',
        });
        setPage(1);
        return loadRules(true);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to save IP firewall rule', {
          id: 'superadmin:security_ip_firewall:create-error',
        });
      })
      .finally(() => {
        setIsCreating(false);
      });
  }, [loadRules, newAction, newIp, newReason]);

  const handleDeleteIp = useCallback(
    (id: string | number) => {
      const target = ipRules.find((r) => String(r.id) === String(id));
      const label = target ? `${target.ip} (${target.type})` : String(id);
      void confirmAction(`Remove IP firewall rule ${label}?`, {
        confirmLabel: 'Remove Rule',
        destructive: true,
      }).then((confirmed) => {
        if (!confirmed) return;
        setDeletingIpId(id);
        void deleteIpFirewallRule(id, createIdempotencyKey())
          .then(() => {
            toast.success('IP firewall rule removed.', {
              id: 'superadmin:security_ip_firewall:delete-success',
            });
            return loadRules(true);
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : 'Failed to remove IP rule', {
              id: 'superadmin:security_ip_firewall:delete-error',
            });
          })
          .finally(() => {
            setDeletingIpId(null);
          });
      });
    },
    [confirmAction, ipRules, loadRules],
  );

  const handleExportLogs = useCallback(() => {
    if (totalItems === 0 && ipRules.length === 0) {
      toast.info('No IP firewall rules available to export.', {
        id: 'superadmin:security_ip_firewall:export-empty',
      });
      return;
    }
    setIsExporting(true);
    void (totalItems <= ipRules.length
      ? Promise.resolve(ipRules)
      : fetchIpFirewallRules({
          page: 1,
          limit: 100,
          action: actionFilter,
          search: debouncedSearch || undefined,
        }).then((payload) => normalizeIpFirewallRules(payload.items)))
      .then((rows) => {
        exportIpFirewallRulesCsv(rows);
        toast.success(`Exported ${rows.length} IP firewall rule(s).`, {
          id: 'superadmin:security_ip_firewall:export-success',
        });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to export IP firewall rules', {
          id: 'superadmin:security_ip_firewall:export-error',
        });
      })
      .finally(() => {
        setIsExporting(false);
      });
  }, [actionFilter, debouncedSearch, ipRules, totalItems]);

  return {
    ipRules,
    loading,
    isRefreshing,
    isCreating,
    isExporting,
    errorMessage,
    newIp,
    setNewIp,
    newAction,
    setNewAction,
    newReason,
    setNewReason,
    actionFilter,
    setActionFilter,
    searchQuery: searchInput,
    setSearchQuery,
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalRulesCount,
    blockedCount,
    allowedCount,
    deletingIpId,
    handleAddIp,
    handleDeleteIp,
    handleExportLogs,
    refetch,
  };
}
