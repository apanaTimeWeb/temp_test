'use client';

import {
  fetchManagerSeatsHistory,
  type FetchManagerSeatsHistoryParams,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.api';
import {
  MANAGER_SEATS_HISTORY_QUERY_KEYS,
  type SeatHistoryQueryScope,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.query_keys';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

/** DATA FLOW: Feature-owned inputs/state -> TanStack Query v5 -> seats_history.api -> backend. */

export function useManagerSeatsHistory(libraryId?: string, params?: FetchManagerSeatsHistoryParams) {
  const scope = useMemo<SeatHistoryQueryScope>(() => {
    const user = getCurrentUser('manager');
    return {
      libraryId: libraryId ?? user?.libraryId ?? undefined,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? undefined,
      dateFrom: params?.dateFrom || undefined,
      dateTo: params?.dateTo || undefined,
    };
  }, [libraryId, params?.dateFrom, params?.dateTo]);

  return useQuery({
    queryKey: MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory(scope),
    queryFn: () => fetchManagerSeatsHistory(params),
  });
}
