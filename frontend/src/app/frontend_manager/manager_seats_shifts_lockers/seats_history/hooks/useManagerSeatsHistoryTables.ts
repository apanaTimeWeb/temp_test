'use client';

import { fetchManagerSeatsHistory } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.api';
import { MANAGER_SEATS_HISTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.query_keys';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** DATA FLOW: Feature-owned inputs/state -> TanStack Query v5 -> seats_history.api -> backend. */

/** Owns Query server-state reads for seat history. */
export function useManagerSeatsHistory(libraryId?: string) {
  return useQuery({
    queryKey: MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory(libraryId),
    queryFn: fetchManagerSeatsHistory,
    placeholderData: keepPreviousData,
  });
}
