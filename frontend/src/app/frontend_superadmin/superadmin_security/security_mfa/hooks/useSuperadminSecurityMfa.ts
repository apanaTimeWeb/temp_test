'use client';

// RESPONSIBILITY: TanStack Query orchestration for MFA policy, break-glass recovery codes, and paginated enrollments.
// FLOW: api -> useSuperadminSecurityMfa -> PageClient & PolicyPanels

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchMfaEnrollments,
  fetchMfaPolicy,
  fetchMfaRecoveryCodes,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api';
import { SUPERADMIN_SECURITY_MFA_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.query_keys';
import { useSuperadminSecurityMfaMutations } from '@/app/frontend_superadmin/superadmin_security/security_mfa/hooks/useSuperadminSecurityMfaMutations';
import type { MfaPolicyState } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import {
  INITIAL_MFA_POLICY,
  mapMfaPolicyResponse,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/utils/SuperadminSecurityMfaMappers';
import { readMfaCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_mfa/utils/SuperadminSecurityMfaScope';

export function useSuperadminSecurityMfa() {
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readMfaCacheScope(), []);
  const [twoFA, setTwoFA] = useState<MfaPolicyState>(INITIAL_MFA_POLICY);
  const twoFARef = useRef<MfaPolicyState>(INITIAL_MFA_POLICY);

  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const [enrollmentPageSize, setEnrollmentPageSizeState] = useState(10);
  const [enrollmentRole, setEnrollmentRoleState] = useState<'All' | 'SuperAdmin' | 'Admin'>('All');
  const [enrollmentSearch, setEnrollmentSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => { twoFARef.current = twoFA; }, [twoFA]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(enrollmentSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [enrollmentSearch]);

  const setEnrollmentSearch = useCallback((value: string) => { setEnrollmentSearchState(value); setEnrollmentPage(1); }, []);
  const setEnrollmentRole = useCallback((role: 'All' | 'SuperAdmin' | 'Admin') => { setEnrollmentRoleState(role); setEnrollmentPage(1); }, []);
  const setEnrollmentPageSize = useCallback((nextSize: number) => { setEnrollmentPageSizeState(nextSize); setEnrollmentPage(1); }, []);

  const enrollmentFilters = useMemo(
    () => ({ page: enrollmentPage, limit: enrollmentPageSize, role: enrollmentRole, search: debouncedSearch || undefined }),
    [enrollmentPage, enrollmentPageSize, enrollmentRole, debouncedSearch],
  );

  const policyQuery = useQuery({ queryKey: SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedPolicy(cacheScope), queryFn: fetchMfaPolicy });
  const codesQuery = useQuery({ queryKey: SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedRecoveryCodes(cacheScope), queryFn: fetchMfaRecoveryCodes });
  const enrollmentsQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedEnrollments(cacheScope, enrollmentFilters),
    queryFn: () => fetchMfaEnrollments(enrollmentFilters),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!policyQuery.data && !codesQuery.data) return;
    setTwoFA((prev) => {
      const next = policyQuery.data ? mapMfaPolicyResponse(prev, policyQuery.data) : prev;
      return codesQuery.data
        ? { ...next, recoveryCodes: codesQuery.data.codes, recoveryCodesGenerated: codesQuery.data.codes.length > 0 }
        : next;
    });
  }, [policyQuery.data, codesQuery.data]);

  const {
    saving, regeneratingCodes, testingAccountId, updateField, handleGenerateRecoveryCodes, handleTestAuth, handleSave,
  } = useSuperadminSecurityMfaMutations({ cacheScope, queryClient, twoFARef, setTwoFA });

  const handleToggleMfa = useCallback((enabled: boolean) => updateField(
    { enabled, enforceSuperadminsOnly: enabled },
    enabled ? 'SuperAdmin Mandatory MFA enabled.' : 'SuperAdmin MFA disabled.',
    'mfa-toggle-toast', true,
  ), [updateField]);

  const handleSelectMethod = useCallback((method: string) => updateField(
    { method }, `Primary authenticator method set to: ${method}`, 'mfa-method-toast',
  ), [updateField]);

  const handleToggleEnforceSuperadmin = useCallback((enforceSuperadminsOnly: boolean) => updateField(
    { enforceSuperadminsOnly },
    enforceSuperadminsOnly ? 'MFA strictly enforced for all SuperAdmins' : 'SuperAdmin-only enforcement relaxed',
    'mfa-enforce-sa-toast',
  ), [updateField]);

  const handleToggleRequireAdmins = useCallback((requireForAdmins: boolean) => updateField(
    { requireForAdmins },
    requireForAdmins ? 'MFA requirement extended to Library Admins' : 'Library Admin MFA requirement optional',
    'mfa-req-adm-toast',
  ), [updateField]);

  const handleToggleStepUp = useCallback((stepUpAuth: boolean) => updateField(
    { stepUpAuth },
    stepUpAuth ? 'Step-Up Authentication enabled' : 'Step-Up Authentication disabled',
    'mfa-stepup-toast',
  ), [updateField]);

  const refetch = useCallback(() => {
    void Promise.all([policyQuery.refetch(), codesQuery.refetch(), enrollmentsQuery.refetch()]);
  }, [policyQuery, codesQuery, enrollmentsQuery]);

  const loading = policyQuery.isLoading || codesQuery.isLoading || enrollmentsQuery.isLoading;
  const isRefreshing = (policyQuery.isFetching || codesQuery.isFetching || enrollmentsQuery.isFetching) && !loading;
  const rawError = policyQuery.error ?? codesQuery.error ?? enrollmentsQuery.error;
  const errorMessage = rawError instanceof Error ? rawError.message : rawError ? 'Failed to load MFA configuration' : null;
  const enrollmentAccounts = enrollmentsQuery.data?.items ?? [];
  const enrollmentTotal = enrollmentsQuery.data?.meta?.total ?? enrollmentsQuery.data?.total ?? enrollmentAccounts.length;

  return {
    loading, isRefreshing, saving, regeneratingCodes, testingAccountId, errorMessage, twoFA,
    enrollmentAccounts, enrollmentTotal, enrollmentPage, setEnrollmentPage, enrollmentPageSize, setEnrollmentPageSize,
    enrollmentRole, setEnrollmentRole, enrollmentSearch, setEnrollmentSearch,
    handleToggleMfa, handleSelectMethod, handleToggleEnforceSuperadmin, handleToggleRequireAdmins, handleToggleStepUp,
    handleGenerateRecoveryCodes, handleTestAuth, handleSave, refetch,
  };
}
