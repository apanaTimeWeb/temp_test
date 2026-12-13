'use client';
// DATA FLOW: AdminSeatsManagementPage -> useAdminSeatsManagementData -> admin_seats_management.api -> backend.

import {
  fetchAdminSeats,
  updateAdminSeatStatus,
} from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_management/api/admin_seats_management.api';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_management/types/AdminSeatsManagementComponentTypes';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function mapSeatRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined
): Seat {
  const st = String(r.status ?? '').trim().toUpperCase();
  const seatStatus: SeatStatus =
    st === 'BROKEN' ? 'Broken' : st === 'MAINTENANCE' || r.isActive === false ? 'Maintenance' : 'Working';
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  return {
    id: String(r.id ?? ''),
    seatNo: String(r.seatCode ?? r.seatNumber ?? r.seatNo ?? '—'),
    branch: String(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName ?? '—'),
    status: seatStatus,
    assignedTo: String(r.student ?? r.assignedTo ?? '—'),
    lastMaintenance: String(r.lastMaintenance ?? r.updatedAt ?? '').slice(0, 10) || '—',
  };
}

export function useAdminSeatsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[]
) {
  const [seats, setSeats] = useState<Seat[]>([]);

  // Effect contract: fetch live seats on branch change; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    void fetchAdminSeats(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load seats', { id: 'admin-seats-load-error' });
          setSeats([]);
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        setSeats(rows.map((raw) => mapSeatRow(raw as Record<string, unknown>, branchNameById, selectedBranchName)));
      })
      .catch((err) => {
        if (active) {
          setSeats([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load seats', { id: 'admin-seats-load-error' });
        }
      });
    return () => { active = false; };
  }, [branches, selectedBranchName, selectedBranchId]);

  const handleToggleMaintenance = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Working' ? 'Maintenance' : 'Working';
    const nextBackendStatus = nextUiStatus === 'Maintenance' ? 'MAINTENANCE' : 'FREE';
    const today = new Date().toISOString().slice(0, 10);
    void updateAdminSeatStatus(seat.id, { status: nextBackendStatus, lastMaintenanceDate: today })
      .then((res) => {
        if (!res.success) {
          toast.error(res.message || 'Failed to update seat status', { id: 'admin-seats-status-error' });
          return;
        }
        setSeats((prev) => prev.map((s) => (s.id === seat.id ? { ...s, status: nextUiStatus, lastMaintenance: today } : s)));
        toast.success(`Seat ${seat.seatNo} marked ${nextUiStatus}`, { id: 'admin-seats-status-success' });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to update seat status', { id: 'admin-seats-status-error' });
      });
  }, []);

  return { seats, handleToggleMaintenance };
}
