'use client';

import { fetchManagerTrustScores } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_SAMPLE_TRUST_SCORE_STUDENTS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/hooks/ManagerFinanceTrustScoresDemoRepository';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export type TrustScoreStudentRecord = (typeof MANAGER_FINANCE_SAMPLE_TRUST_SCORE_STUDENTS)[number];

function parseTrustScoresPayload(data: unknown): TrustScoreStudentRecord[] {
  if (Array.isArray(data)) {
    return data as TrustScoreStudentRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as TrustScoreStudentRecord[];
  }
  return [];
}

/** Manages live trust score records fetching and demo-vs-live data separation. */
export function useManagerFinanceTrustScoresData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveStudents, setLiveStudents] = useState<TrustScoreStudentRecord[]>(() =>
    isDemoMode ? MANAGER_FINANCE_SAMPLE_TRUST_SCORE_STUDENTS : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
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
  }, [isDemoMode]);

  return {
    students: liveStudents,
  };
}
