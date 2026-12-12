'use client';

import {
  createAdminShift,
  deleteAdminShift,
  fetchAdminShifts,
  updateAdminShift,
} from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_management/api/admin_shifts_management.api';
import { ADMIN_SHIFTS_DEMO_SHIFTS } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_management/config/admin_shifts_management.demo_data';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_management/types/AdminShiftsManagementTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

function mapShiftRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined
): AdminShiftsShift {
  const resolvedRupees =
    r.monthlyFeeMinor !== undefined
      ? Math.round(Number(r.monthlyFeeMinor) / 100)
      : r.feeMinor !== undefined
        ? Math.round(Number(r.feeMinor) / 100)
        : typeof r.feeRupees === 'number'
          ? r.feeRupees
          : undefined;
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? 'Shift'),
    startTime: String(r.startTime ?? '06:00'),
    endTime: String(r.endTime ?? '12:00'),
    capacity: Number(r.capacity ?? 0),
    occupancy: Number(r.occupancy ?? 0),
    active: r.active !== false && String(r.status ?? 'ACTIVE').toUpperCase() !== 'INACTIVE',
    branchName: String(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName ?? ''),
    ...(resolvedRupees !== undefined ? { monthlyPrice: resolvedRupees } : {}),
  };
}

export function useAdminShiftsManagementData(
  isDemoMode: boolean,
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[]
) {
  const [shifts, setShifts] = useState<AdminShiftsShift[]>(() => (isDemoMode ? [...ADMIN_SHIFTS_DEMO_SHIFTS] : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    void fetchAdminShifts(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load shifts', { id: 'admin-shifts-load-error' });
          setShifts([]);
          return;
        }
        const rows = Array.isArray(res.data) ? res.data : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items) ? ((res.data as { items: unknown[] }).items) : [];
        setShifts(rows.map((raw) => mapShiftRow(raw as Record<string, unknown>, branchNameById, selectedBranchName)));
      })
      .catch((err) => {
        if (active) {
          setShifts([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load shifts', { id: 'admin-shifts-load-error' });
        }
      });
    return () => { active = false; };
  }, [branches, isDemoMode, selectedBranchName, selectedBranchId]);

  const handleToggleShiftActive = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    const nextActive = !target.active;
    if (!isDemoMode) {
      try {
        const res = await updateAdminShift(shiftId, { status: nextActive ? 'ACTIVE' : 'INACTIVE' });
        if (!res.success) { toast.error(res.message || 'Failed to update shift status', { id: 'admin-shifts-toggle-error' }); return; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update shift status', { id: 'admin-shifts-toggle-error' });
        return;
      }
    }
    setShifts((prev) => prev.map((s) => (s.id === shiftId ? { ...s, active: nextActive } : s)));
    if (target.active) toast.info(`Shift "${target.name}" deactivated`, { id: 'admin-shifts-toggle' });
    else toast.success(`Shift "${target.name}" activated`, { id: 'admin-shifts-toggle' });
  };

  const handleDeleteShift = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!isDemoMode) {
      try {
        const res = await deleteAdminShift(shiftId);
        if (!res.success) { toast.error(res.message || 'Failed to delete shift', { id: 'admin-shifts-delete-error' }); return; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete shift', { id: 'admin-shifts-delete-error' });
        return;
      }
    }
    setShifts((prev) => prev.filter((s) => s.id !== shiftId));
    toast.success(`Shift "${target?.name || shiftId}" deleted`, { id: 'admin-shifts-delete' });
  };

  const handleSaveShift = async (updatedShift: AdminShiftsShift) => {
    if (!isDemoMode) {
      try {
        const res = await updateAdminShift(updatedShift.id, {
          name: updatedShift.name, startTime: updatedShift.startTime, endTime: updatedShift.endTime, capacity: updatedShift.capacity,
          status: updatedShift.active ? 'ACTIVE' : 'INACTIVE',
          ...(updatedShift.monthlyPrice !== undefined ? { monthlyFeeMinor: Math.max(0, Math.round(updatedShift.monthlyPrice * 100)) } : {}),
        });
        if (!res.success) { toast.error(res.message || 'Failed to save shift changes', { id: 'admin-shifts-save-error' }); return; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save shift changes', { id: 'admin-shifts-save-error' });
        return;
      }
    }
    setShifts((prev) => prev.map((s) => (s.id === updatedShift.id ? updatedShift : s)));
    toast.success(`Shift "${updatedShift.name}" updated`, { id: 'admin-shifts-save' });
  };

  const handleAddShift = async (newShift: AdminShiftsShift, fallbackBranchId: string | undefined) => {
    if (!isDemoMode) {
      const branchId = (selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : undefined) ?? fallbackBranchId;
      try {
        const res = await createAdminShift({
          ...(branchId && UUID_PATTERN.test(branchId) ? { branchId } : {}),
          name: newShift.name, startTime: newShift.startTime, endTime: newShift.endTime, capacity: newShift.capacity,
          monthlyFeeMinor: Math.max(0, Math.round((newShift.monthlyPrice ?? 0) * 100)),
        });
        if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
          toast.error(res.message || 'Failed to create shift', { id: 'admin-shifts-create-error' });
          return;
        }
        setShifts((prev) => [...prev, { ...newShift, id: String((res.data as Record<string, unknown>).id) }]);
        toast.success(`Shift "${newShift.name}" created`, { id: 'admin-shifts-create' });
        return;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create shift', { id: 'admin-shifts-create-error' });
        return;
      }
    }
    setShifts((prev) => [...prev, newShift]);
  };

  return { shifts, setShifts, handleToggleShiftActive, handleDeleteShift, handleSaveShift, handleAddShift };
}
