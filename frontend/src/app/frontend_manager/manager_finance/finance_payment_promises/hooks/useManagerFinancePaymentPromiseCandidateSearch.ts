'use client';
// RESPONSIBILITY: Debounced server-side candidate lookup for payment promises Add modal (keeps selected student pinned).

import { fetchManagerPaymentPromiseMembers } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import type { ManagerFinancePaymentPromiseCandidate } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { useEffect, useMemo, useState } from 'react';

export function useManagerFinancePaymentPromiseCandidateSearch(
  isOpen: boolean,
  baseCandidates: ManagerFinancePaymentPromiseCandidate[],
) {
  const [candidateSearch, setCandidateSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchedCandidates, setSearchedCandidates] = useState<ManagerFinancePaymentPromiseCandidate[] | null>(null);
  const [selectedCandidateCache, setSelectedCandidateCache] = useState<ManagerFinancePaymentPromiseCandidate | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCandidateSearch('');
      setDebouncedSearch('');
      setSearchedCandidates(null);
      return;
    }
    const timer = window.setTimeout(() => setDebouncedSearch(candidateSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [isOpen, candidateSearch]);

  useEffect(() => {
    if (!isOpen || !debouncedSearch) {
      setSearchedCandidates(null);
      return;
    }
    let active = true;
    fetchManagerPaymentPromiseMembers(debouncedSearch)
      .then((res) => {
        if (!active) return;
        if (res.success) setSearchedCandidates(res.data);
      })
      .catch(() => {
        // Keep base candidates visible on transient search failure
      });
    return () => { active = false; };
  }, [isOpen, debouncedSearch]);

  const effectiveCandidates = useMemo(() => {
    const base = searchedCandidates ?? baseCandidates;
    if (selectedCandidateCache && !base.some((c) => c.id === selectedCandidateCache.id)) {
      return [selectedCandidateCache, ...base];
    }
    return base;
  }, [searchedCandidates, baseCandidates, selectedCandidateCache]);

  return {
    candidateSearch,
    setCandidateSearch,
    effectiveCandidates,
    setSelectedCandidateCache,
  };
}
