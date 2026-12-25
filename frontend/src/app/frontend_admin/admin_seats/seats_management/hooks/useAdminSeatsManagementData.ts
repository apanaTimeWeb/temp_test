'use client';
// DATA FLOW: AdminSeatsManagementPage -> useAdminSeatsManagementData -> admin_seats_management.api -> backend.

import {
  ADMIN_SEATS_MANAGEMENT_QUERY_KEYS,
  buildSeatsManagementScopeKey,
  type AdminSeatsManagementQueryScope,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import {
  fetchAdminSeats,
  fetchAdminSeatShifts,
  type AdminSeatBackendStatus,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import {
  useAdminSeatsManagementMutations,
  type SeatsManagementMutationMessages,
} from '@/app/frontend_admin/admin_seats/seats_management/hooks/useAdminSeatsManagementMutations';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';

function mapSeatRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined,
): Seat {
  const st = String(r.status ?? '').trim().toUpperCase();
  const seatStatus: SeatStatus =
    st === 'BROKEN' ? 'Broken' : st === 'MAINTENANCE' || r.isActive === false ? 'Maintenance' : st === 'OCCUPIED' ? 'Occupied' : 'Working';
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  const maintenanceRaw = r.lastMaintenanceDate ?? r.lastMaintenance ?? '';
  return {
    id: String(r.id ?? ''),
    seatNo: displayValue(r.seatCode ?? r.seatNumber ?? r.seatNo),
    branch: displayValue(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName),
    branchId: branchId || undefined,
    shiftId: typeof r.shiftId === 'string' && r.shiftId ? r.shiftId : null,
    zoneLabel: typeof r.zoneLabel === 'string' ? r.zoneLabel : undefined,
    maintenanceNote: typeof r.maintenanceNote === 'string' ? r.maintenanceNote : undefined,
    status: seatStatus,
    assignedTo: displayValue(r.assignedTo ?? r.student),
    lastMaintenance: displayValue(String(maintenanceRaw ?? '').slice(0, 10)),
  };
}

export function mapUiStatusToBackend(status: SeatStatus): AdminSeatBackendStatus {
  if (status === 'Occupied') return 'OCCUPIED';
  if (status === 'Broken') return 'BROKEN';
  if (status === 'Maintenance') return 'MAINTENANCE';
  return 'FREE';
}

function buildSessionScope(branchId?: string): AdminSeatsManagementQueryScope {
  const user = getCurrentUser('admin');
  const scope: AdminSeatsManagementQueryScope = { branchId };
  if (user?.libraryId) scope.libraryId = user.libraryId;
  if (user?.userId) scope.userId = user.userId;
  if (user?.role) scope.role = user.role;
  return scope;
}

export function useAdminSeatsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[],
  mutationMessages?: SeatsManagementMutationMessages,
) {
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildSeatsManagementScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);
  const mutations = useAdminSeatsManagementMutations(mutationMessages);

  const seatsQuery = useQuery({
    queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminSeats(selectedBranchId),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
  });

  const shiftsQuery = useQuery({
    queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.shifts(scope),
    queryFn: () => fetchAdminSeatShifts(selectedBranchId),
    staleTime: 60_000,
  });

  const seats = useMemo(() => {
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    return (seatsQuery.data ?? []).map((raw) => mapSeatRow(raw, branchNameById, selectedBranchName));
  }, [seatsQuery.data, branches, selectedBranchName]);

  return {
    seats,
    shifts: shiftsQuery.data ?? [],
    isLoading: seatsQuery.isPending,
    isPending: seatsQuery.isPending,
    isError: seatsQuery.isError,
    error: seatsQuery.error,
    refetch: seatsQuery.refetch,
    ...mutations,
  };
}
