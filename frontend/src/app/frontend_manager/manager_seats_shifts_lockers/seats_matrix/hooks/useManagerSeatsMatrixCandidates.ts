'use client';

import { fetchManagerSeatMatrixCandidates } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** DATA FLOW: seats_matrix modals -> this hook (TanStack Query v5) -> seats_matrix.api -> /api/v1/manager/seats/matrix/candidates. */

/** Fetches active library member candidates available for seat assignment. */
export function useManagerSeatsMatrixCandidates(libraryId?: string) {
  return useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates(libraryId),
    queryFn: fetchManagerSeatMatrixCandidates,
    placeholderData: keepPreviousData,
  });
}
