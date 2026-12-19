'use client';
// RESPONSIBILITY: TanStack Query orchestration for live tenant isolation libraries & isolation probe verification.
// DATA FLOW: superadmin_security_overview.api.ts -> useSuperadminSecurityIsolationProbe -> SuperadminSecurityOverviewTenantIsolationCard

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { extractSecurityOverviewArray } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewEnvelope';
import { readSecurityOverviewCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewScope';
import {
  fetchSecurityIsolationLibraries,
  runSecurityIsolationProbe,
  type SecurityIsolationLibraryOption,
  type SecurityIsolationProbeResult,
} from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';
import { SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.query_keys';

export function useSuperadminSecurityIsolationProbe() {
  const [sourceTenant, setSourceTenant] = useState('');
  const [targetTenant, setTargetTenant] = useState('');
  const cacheScope = useMemo(() => readSecurityOverviewCacheScope(), []);
  const idempotencyIntentRef = useRef<{ sig: string; key: string } | null>(null);

  const librariesQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.scopedLibraries(cacheScope),
    queryFn: async (): Promise<SecurityIsolationLibraryOption[]> => {
      const res = await fetchSecurityIsolationLibraries();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load library tenants');
      }
      const rawItems = extractSecurityOverviewArray(res) ?? [];
      return rawItems
        .map((raw) => {
          const item = (raw ?? {}) as Record<string, unknown>;
          const id = String(item.id ?? '').trim();
          const name = String(item.name ?? '').trim();
          if (!id || !name) return null;
          return {
            id,
            code: String(item.code ?? ''),
            name,
          };
        })
        .filter((x): x is SecurityIsolationLibraryOption => x !== null);
    },
    staleTime: 60 * 1000,
  });

  const libraries = librariesQuery.data ?? [];

  useEffect(() => {
    if (libraries.length > 0 && !sourceTenant) {
      setSourceTenant(libraries[0].id);
      setTargetTenant((libraries[1] ?? libraries[0]).id);
    }
  }, [libraries, sourceTenant]);

  const probeMutation = useMutation({
    mutationFn: async (params: { sourceLibraryId: string; targetLibraryId: string; endpoint: string }): Promise<SecurityIsolationProbeResult> => {
      const sig = JSON.stringify(params);
      if (!idempotencyIntentRef.current || idempotencyIntentRef.current.sig !== sig) {
        idempotencyIntentRef.current = { sig, key: createIdempotencyKey() };
      }
      const res = await runSecurityIsolationProbe(params, idempotencyIntentRef.current.key);
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to run tenant isolation probe');
      }
      return res.data;
    },
    onSuccess: () => {
      idempotencyIntentRef.current = null;
    },
  });

  const runProbe = (endpoint: string) => {
    if (!sourceTenant || !targetTenant) return;
    probeMutation.mutate({
      sourceLibraryId: sourceTenant,
      targetLibraryId: targetTenant,
      endpoint,
    });
  };

  return {
    libraries,
    isLoadingLibraries: librariesQuery.isPending,
    librariesError: librariesQuery.error instanceof Error ? librariesQuery.error.message : null,
    sourceTenant,
    setSourceTenant,
    targetTenant,
    setTargetTenant,
    runProbe,
    isProbing: probeMutation.isPending,
    probeError: probeMutation.error instanceof Error ? probeMutation.error.message : null,
    probeResult: probeMutation.data ?? null,
  };
}
