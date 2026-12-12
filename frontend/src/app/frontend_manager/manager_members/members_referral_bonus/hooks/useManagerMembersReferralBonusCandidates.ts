'use client';

import { fetchManagerReferralBonusMembers } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_REFERRAL_DEMO_CANDIDATES } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.demo_data';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

/** Manages candidate student options for the Add Referral modal without cross-submodule imports. */
export function useManagerMembersReferralBonusCandidates(isOpen: boolean) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveCandidates, setLiveCandidates] = useState<Array<{ id: string; name: string; phone: string; seat?: string; status: string }>>([]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    let active = true;
    void fetchManagerReferralBonusMembers()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load member candidates', { id: 'referral-candidates-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setLiveCandidates(
          rows.map((raw) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.memberCode ?? r.id ?? ''),
              name: String(r.name ?? 'Member'),
              phone: String(r.phone ?? ''),
              seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
              status: String(r.status ?? 'Active'),
            };
          }),
        );
      })
      .catch((err) => {
        if (!active) return;
        setLiveCandidates([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load member candidates', { id: 'referral-candidates-error' });
      });
    return () => { active = false; };
  }, [isOpen, isDemoMode]);

  return useMemo(() => (isDemoMode ? MANAGER_REFERRAL_DEMO_CANDIDATES : liveCandidates), [isDemoMode, liveCandidates]);
}
