'use client';
// RESPONSIBILITY: Atomic URL query synchronization and Back/Forward state reconciliation for Seat Gap Report.

import { ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/constants/admin_accounts_seat_gap_report.constants';
import type { AdminAccountsSeatGapTimeHorizon } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportTimeHorizonBar';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

type StatusOpt = (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number];
const parseStatus = (v: string | null): StatusOpt =>
  ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS.includes(v as StatusOpt) ? (v as StatusOpt) : 'all';
const parseRange = (v: string | null): AdminAccountsSeatGapTimeHorizon =>
  v === 'today' || v === 'this_week' || v === 'this_month' || v === 'custom' ? v : 'all';
const parsePage = (v: string | null): number => Math.max(0, Math.floor(Number(v ?? '0') || 0));

export function useAdminAccountsSeatGapUrlSync(selectedBranchId?: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [shiftFilter, setShiftFilter] = useState<string>(searchParams.get('shift')?.trim() || 'all');
  const [statusFilter, setStatusFilter] = useState<StatusOpt>(parseStatus(searchParams.get('status')));
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [timeRange, setTimeRange] = useState<AdminAccountsSeatGapTimeHorizon>(parseRange(searchParams.get('range')));
  const [customStartDate, setCustomStartDate] = useState(searchParams.get('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(searchParams.get('to') ?? '');
  const [tablePage, setTablePage] = useState(() => parsePage(searchParams.get('page')));
  const searchParamsStr = searchParams.toString();
  const prevStrRef = useRef(searchParamsStr);

  const syncUrlParams = useCallback((patch: Partial<{ shift: string; status: string; q: string; range: AdminAccountsSeatGapTimeHorizon; from: string; to: string; page: number }>) => {
    const params = new URLSearchParams(prevStrRef.current);
    const vals = {
      shift: patch.shift ?? shiftFilter, status: patch.status ?? statusFilter, q: patch.q ?? debouncedSearch,
      range: patch.range ?? timeRange, from: patch.from ?? customStartDate, to: patch.to ?? customEndDate, page: patch.page ?? tablePage,
    };
    if (vals.shift && vals.shift !== 'all') params.set('shift', vals.shift); else params.delete('shift');
    if (vals.status && vals.status !== 'all') params.set('status', vals.status); else params.delete('status');
    if (vals.q.trim()) params.set('q', vals.q.trim()); else params.delete('q');
    if (vals.range !== 'all') params.set('range', vals.range); else params.delete('range');
    if (vals.range === 'custom' && vals.from) params.set('from', vals.from); else params.delete('from');
    if (vals.range === 'custom' && vals.to) params.set('to', vals.to); else params.delete('to');
    if (vals.page > 0) params.set('page', String(vals.page)); else params.delete('page');
    const nextStr = params.toString();
    if (nextStr !== prevStrRef.current) {
      prevStrRef.current = nextStr;
      router.replace(`${pathname}${nextStr ? `?${nextStr}` : ''}`, { scroll: false });
    }
  }, [shiftFilter, statusFilter, debouncedSearch, timeRange, customStartDate, customEndDate, tablePage, pathname, router]);

  useEffect(() => {
    if (prevStrRef.current === searchParamsStr) return;
    prevStrRef.current = searchParamsStr;
    const nq = searchParams.get('q') ?? '';
    setShiftFilter(searchParams.get('shift')?.trim() || 'all');
    setStatusFilter(parseStatus(searchParams.get('status')));
    setTimeRange(parseRange(searchParams.get('range')));
    setCustomStartDate(searchParams.get('from') ?? '');
    setCustomEndDate(searchParams.get('to') ?? '');
    setSearch(nq); setDebouncedSearch(nq);
    setTablePage(parsePage(searchParams.get('page')));
  }, [searchParamsStr, searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => { syncUrlParams({ q: debouncedSearch }); }, [debouncedSearch, syncUrlParams]);

  const prevBranchRef = useRef(selectedBranchId);
  useEffect(() => {
    if (prevBranchRef.current !== selectedBranchId) {
      prevBranchRef.current = selectedBranchId;
      setTablePage(0);
      syncUrlParams({ page: 0 });
    }
  }, [selectedBranchId, syncUrlParams]);

  const updateFilter = useCallback((key: 'shift' | 'status', value: string) => {
    const nextVal = value || 'all';
    if (key === 'shift') setShiftFilter(nextVal); else setStatusFilter(nextVal as StatusOpt);
    setTablePage(0);
    syncUrlParams({ [key]: nextVal, page: 0 });
  }, [syncUrlParams]);

  return {
    shiftFilter, statusFilter, search, debouncedSearch, timeRange, customStartDate, customEndDate, tablePage,
    setSearch: (val: string) => { setSearch(val); setTablePage(0); },
    setTimeRange: (next: AdminAccountsSeatGapTimeHorizon) => { setTimeRange(next); setTablePage(0); syncUrlParams({ range: next, page: 0 }); },
    setCustomStartDate: (val: string) => { setCustomStartDate(val); setTablePage(0); syncUrlParams({ from: val, page: 0 }); },
    setCustomEndDate: (val: string) => { setCustomEndDate(val); setTablePage(0); syncUrlParams({ to: val, page: 0 }); },
    setTablePage: (p: number) => { setTablePage(p); syncUrlParams({ page: p }); },
    updateFilter,
  };
}
