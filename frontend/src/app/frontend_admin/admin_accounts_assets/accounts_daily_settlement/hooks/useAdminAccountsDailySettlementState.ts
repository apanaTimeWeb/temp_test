'use client';

import { fetchDailySettlements } from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import { ADMIN_DAILY_SETTLEMENT_FIXTURES } from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/config/admin_accounts_daily_settlement.demo_data';
import type {
  DailySettlementRecord,
  SettlementStatus,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export type TabFilter = 'ALL' | SettlementStatus;

export function useAdminAccountsDailySettlementState(
  initialRecords?: DailySettlementRecord[]
) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [records, setRecords] = useState<DailySettlementRecord[]>(() =>
    initialRecords ?? (isDemoMode ? ADMIN_DAILY_SETTLEMENT_FIXTURES : [])
  );

  useEffect(() => {
    if (isDemoMode || initialRecords !== undefined) return;
    let active = true;
    void fetchDailySettlements()
      .then((rows) => {
        if (active) setRecords(rows);
      })
      .catch((err) => {
        if (active) {
          setRecords([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load daily settlements', {
            id: 'admin-daily-settlement-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [initialRecords, isDemoMode]);
  const [tabFilter, setTabFilter] = useState<TabFilter>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [approvingRecord, setApprovingRecord] = useState<DailySettlementRecord | null>(null);
  const [flaggingRecord, setFlaggingRecord] = useState<DailySettlementRecord | null>(null);

  const availableBranches = useMemo(() => {
    const branchMap = new Map<string, string>();
    records.forEach((r) => branchMap.set(r.branchId, r.branchName));
    return Array.from(branchMap.entries()).map(([id, name]) => ({ id, name }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (tabFilter !== 'ALL' && r.status !== tabFilter) return false;
      if (
        branchFilter !== 'ALL' &&
        r.branchId.toLowerCase() !== branchFilter.toLowerCase() &&
        !r.branchName.toLowerCase().includes(branchFilter.toLowerCase())
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesManager = r.managerName.toLowerCase().includes(query);
        const matchesBranch = r.branchName.toLowerCase().includes(query);
        const matchesRef = r.bankReferenceNumber?.toLowerCase().includes(query) ?? false;
        if (!matchesManager && !matchesBranch && !matchesRef) return false;
      }
      return true;
    });
  }, [records, tabFilter, branchFilter, searchQuery]);

  const updateRecordStatus = useCallback((id: string, updates: Partial<DailySettlementRecord>) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  }, []);

  return {
    records,
    setRecords,
    filteredRecords,
    tabFilter,
    setTabFilter,
    branchFilter,
    setBranchFilter,
    searchQuery,
    setSearchQuery,
    availableBranches,
    approvingRecord,
    setApprovingRecord,
    flaggingRecord,
    setFlaggingRecord,
    updateRecordStatus,
  };
}
