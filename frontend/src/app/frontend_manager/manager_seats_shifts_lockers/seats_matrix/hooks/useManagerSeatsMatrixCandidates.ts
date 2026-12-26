'use client';

import { fetchManagerSeatMatrixCandidates } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import {
  MANAGER_SEATS_MATRIX_QUERY_KEYS,
  type SeatMatrixQueryScope,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

/** DATA FLOW: seats_matrix modals -> this hook (TanStack Query v5) -> seats_matrix.api -> /api/v1/manager/seats/matrix/candidates. */

/** Fetches active library member candidates available for seat assignment. */
export function useManagerSeatsMatrixCandidates(libraryId?: string) {
  const session = useMemo(() => {
    const user = getCurrentUser('manager');
    return {
      libraryId: libraryId ?? user?.libraryId ?? undefined,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? undefined,
    } satisfies SeatMatrixQueryScope;
  }, [libraryId]);

  return useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates(session),
    queryFn: fetchManagerSeatMatrixCandidates,
  });
}
