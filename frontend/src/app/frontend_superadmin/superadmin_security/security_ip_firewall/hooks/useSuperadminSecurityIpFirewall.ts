'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchIpFirewallRules,
  createIpFirewallRule,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';

export type SuperadminSecurityIpRuleRow = SuperadminSecurityOperationsPanelsProps['ipRules'][number];

function resolveAction(rule: SuperadminSecurityIpRuleRow): string {
  const rec = rule as unknown as { type?: unknown; action?: unknown };
  return String(rec.type ?? rec.action ?? '').toUpperCase();
}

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
      const normalized = items.map((raw) => {
        const rec = (raw ?? {}) as Record<string, unknown>;
        const rawAction = String(rec.type ?? rec.action ?? 'BLOCK').toUpperCase();
        return {
          id: rec.id as number,
          ip: String(rec.ip ?? rec.cidr ?? ''),
          type: rawAction === 'ALLOW' || rawAction === 'ALLOWED' ? 'ALLOWED' : 'BLOCKED',
          reason: String(rec.reason ?? ''),
          date: String(rec.date ?? rec.createdAt ?? ''),
        } as SuperadminSecurityIpRuleRow;
      });
      if (!signal || signal.active) {
        setIpRules(normalized);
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

  const handleExportLogs = useCallback(() => {
    const headers = ['id', 'ip', 'type', 'reason', 'date'];
    const cell = (value: unknown) => {
      const s = String(value ?? '');
      return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    const csv = [
      headers.map(cell).join(','),
      ...ipRules.map((row) =>
        [row.id, row.ip, resolveAction(row), row.reason, row.date].map(cell).join(','),
      ),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'superadmin_ip_firewall_rules.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }, [ipRules]);

  const blockedCount = useMemo(
    () => ipRules.filter((r) => resolveAction(r).includes('BLOCK')).length,
    [ipRules],
  );
  const allowedCount = useMemo(
    () => ipRules.filter((r) => resolveAction(r).includes('ALLOW')).length,
    [ipRules],
  );

  return {
    ipRules,
    loading,
    errorMessage,
    newIp,
    setNewIp,
    blockedCount,
    allowedCount,
    handleAddIp,
    handleForceLogout,
    handleExportLogs,
    showToast,
  };
}
