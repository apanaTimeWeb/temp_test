'use client';

import { fetchManagerTrustScores } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export type { TrustScoreStudentRecord };

function parseTrustScoresPayload(data: unknown): TrustScoreStudentRecord[] {
  if (Array.isArray(data)) {
    return data as TrustScoreStudentRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as TrustScoreStudentRecord[];
  }
  return [];
}

/** Manages live trust score records fetching. */
export function useManagerFinanceTrustScoresData() {
  const [liveStudents, setLiveStudents] = useState<TrustScoreStudentRecord[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerTrustScores()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load trust scores', { id: 'trust-scores-load-error' });
          return;
        }
        setLiveStudents(parseTrustScoresPayload(res.data));
      })
      .catch((err) => {
        if (!active) return;
        setLiveStudents([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load trust scores', {
          id: 'trust-scores-load-error',
        });
      });
    return () => {
      active = false;
    };
  }, []);

  return {
    students: liveStudents,
  };
}
