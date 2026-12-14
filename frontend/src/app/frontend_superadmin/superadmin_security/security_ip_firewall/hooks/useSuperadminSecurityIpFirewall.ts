'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchIpFirewallRules,
  createIpFirewallRule,
  deleteIpFirewallRule,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import {
  exportIpFirewallRulesCsv,
  normalizeIpFirewallRules,
  resolveIpRuleAction,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/utils/SuperadminSecurityIpFirewallExport';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';

export type SuperadminSecurityIpRuleRow = SuperadminSecurityOperationsPanelsProps['ipRules'][number];

/**
 * Owns live IP firewall data loading, CIDR rule creation with idempotency keys,
 * and derived KPI counters for the SuperAdmin IP Firewall module.
 */
export function useSuperadminSecurityIpFirewall() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [ipRules, setIpRules] = useState<SuperadminSecurityIpRuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newIp, setNewIp] = useState('');
  const [deletingIpId, setDeletingIpId] = useState<string | number | null>(null);
  const createKeyRef = useRef<string | null>(null);

  const loadRules = useCallback(async (signal?: { active: boolean }) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchIpFirewallRules();
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to load IP firewall rules');
      }
      const items = extractSuperadminArray(res) ?? [];
      if (!signal || signal.active) {
        setIpRules(normalizeIpFirewallRules(items));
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
      }
    }
  }, []);

  useEffect(() => {
    const signal = { active: true };
    void loadRules(signal);
    return () => {
      signal.active = false;
    };
  }, [loadRules]);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:security_ip_firewall:feedback' });
  }, []);

  const handleForceLogout = useCallback(
    (id: number) => {
      showToast(tCopy('COPY.SESSION_TERMINATION_UNAVAILABLE', { id }));
    },
    [showToast, tCopy],
  );

  const handleAddIp = useCallback(() => {
    const cidr = newIp.trim();
    if (!cidr) return;
    const key = createKeyRef.current ?? createIdempotencyKey();
    createKeyRef.current = key;
    void createIpFirewallRule(
      { cidr, action: 'BLOCK', reason: 'Blocked via SuperAdmin IP Firewall console' },
      key,
    )
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to save IP rule');
        }
        createKeyRef.current = null;
        setNewIp('');
        toast.success(`IP rule "${cidr}" saved.`, {
          id: 'superadmin:security_ip_firewall:create-success',
        });
        return loadRules();
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Operation failed', {
          id: 'superadmin:security_ip_firewall:create-error',
        });
      });
  }, [loadRules, newIp]);

  const handleDeleteIp = useCallback(
    (id: string | number) => {
      setDeletingIpId(id);
      void deleteIpFirewallRule(id, createIdempotencyKey())
        .then((res) => {
          if (res && typeof res === 'object' && 'success' in res && !res.success) {
            throw new Error(res.message || 'Failed to remove IP rule');
          }
          toast.success('IP firewall rule removed.', { id: 'superadmin:security_ip_firewall:delete-success' });
          return loadRules();
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : 'Failed to remove IP rule', {
            id: 'superadmin:security_ip_firewall:delete-error',
          });
        })
        .finally(() => {
          setDeletingIpId(null);
        });
    },
    [loadRules],
  );

  const handleExportLogs = useCallback(() => {
    exportIpFirewallRulesCsv(ipRules);
  }, [ipRules]);

  const blockedCount = useMemo(() => ipRules.filter((r) => resolveIpRuleAction(r).includes('BLOCK')).length, [ipRules]);
  const allowedCount = useMemo(() => ipRules.filter((r) => resolveIpRuleAction(r).includes('ALLOW')).length, [ipRules]);

  return {
    ipRules, loading, errorMessage, newIp, setNewIp, deletingIpId,
    blockedCount, allowedCount, handleAddIp, handleDeleteIp, handleForceLogout, handleExportLogs, showToast,
  };
}
