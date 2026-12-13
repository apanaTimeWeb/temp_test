'use client';

import { fetchDailySettlements } from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import type {
  DailySettlementRecord,
  SettlementStatus,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export type TabFilter = 'ALL' | SettlementStatus;

export function useAdminAccountsDailySettlementState(
  initialRecords?: DailySettlementRecord[]
) {
  const [records, setRecords] = useState<DailySettlementRecord[]>(() => initialRecords ?? []);
  const [isLoading, setIsLoading] = useState(initialRecords === undefined);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSettlements = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const rows = await fetchDailySettlements();
      if (isMounted && !isMounted()) return;
      setRecords(rows);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load daily settlements';
      setRecords([]);
      setIsError(true);
      setErrorMessage(msg);
      toast.error(msg, { id: 'admin-daily-settlement-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRecords !== undefined) return;
    let active = true;
    void loadSettlements(() => active);
    return () => {
      active = false;
    };
  }, [initialRecords, loadSettlements]);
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
    isLoading,
    isError,
    errorMessage,
    refetch: () => loadSettlements(),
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
