'use client';
// DATA FLOW: accounts_seat_gap_report views -> these hooks -> accounts_seat_gap_report.api -> backend; surfaces fetch errors cleanly.

import {
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerSeatGapReportData() {
  const [gapList, setGapList] = useState<GapRow[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerSeatGapReport()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load seat gap report.', { id: 'manager-seat-gap-fetch-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { rows?: unknown }).rows)
            ? (res.data as { rows: unknown[] }).rows
            : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
              ? (res.data as { items: unknown[] }).items
              : [];
        setGapList(rows as GapRow[]);
      })
      .catch((err) => {
        if (active) {
          setGapList([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load seat gap report.', {
            id: 'manager-seat-gap-fetch-error',
          });
        }
      });
    return () => { active = false; };
  }, []);

  const updateSeatStatus = useCallback((seatNo: string, nextStatus: 'vacant' | 'maintenance') => {
    setGapList((prev) => prev.map((r) => (r.seatNo === seatNo ? { ...r, status: nextStatus } : r)));
  }, []);

  return { gapList, updateSeatStatus };
}

export function useManagerSeatGapRetargetLeads(isOpen: boolean) {
  const [liveLeads, setLiveLeads] = useState<MatchingLead[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void fetchManagerSeatGapEnquiries()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load matching enquiries.', { id: 'manager-seat-gap-leads-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setLiveLeads(
          rows.map((raw) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.id ?? ''),
              name: String(r.name ?? 'Lead'),
              phone: String(r.phone ?? ''),
              preferredShift: String(r.preferredShift ?? 'Morning'),
              preferredFloor: String(r.preferredFloor ?? 'Any Floor'),
              budget: String(r.budget ?? '—'),
              intent: (r.status === 'VISITED' || r.status === 'FOLLOW_UP' ? 'High' : 'Medium') as MatchingLead['intent'],
              inquiryDate: String(r.enquiryDate ?? r.createdAt ?? '').slice(0, 10),
              status: String(r.status ?? 'New'),
            };
          }),
        );
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load matching enquiries.', {
            id: 'manager-seat-gap-leads-error',
          });
        }
      });
    return () => { active = false; };
  }, [isOpen]);

  return liveLeads;
}
