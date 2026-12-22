'use client';
// RESPONSIBILITY: TanStack Query orchestration for live libraries lookup & backend API guard policy evaluation.
// DATA FLOW: superadmin_integrations_overview.api.ts -> useSuperadminIntegrationsApiGuardProbe -> SuperadminIntegrationsOverviewApiGuardSimulatorModal

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import {
  extractIntegrationsArray,
  readIntegrationsScope,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import {
  fetchIntegrationsLibraries,
  runApiGuardProbe,
  type ApiGuardSimulationResult,
  type IntegrationsLibraryOption,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';

export type ProbeScenario = 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
export type HttpMethod = 'POST' | 'GET' | 'PUT' | 'DELETE';

export function useSuperadminIntegrationsApiGuardProbe(enabled: boolean) {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS.COPY');
  const [selectedLibraryId, setSelectedLibraryId] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);
  const scope = useMemo(() => readIntegrationsScope(), []);

  const librariesQuery = useQuery({
    queryKey: SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS.scopedLibraries(scope),
    enabled,
    queryFn: async (): Promise<IntegrationsLibraryOption[]> => {
      const res = await fetchIntegrationsLibraries();
      if (!res.success) {
        throw new Error(t('LOAD_LIBRARIES_ERROR'));
      }
      const rawItems = extractIntegrationsArray(res) ?? [];
      return rawItems
        .map((raw) => {
          const rec = (raw ?? {}) as Record<string, unknown>;
          const id = String(rec.id ?? '').trim();
          const name = String(rec.name ?? '').trim();
          if (!id || !name) return null;
          return {
            id,
            name,
            code: String(rec.code ?? ''),
          };
        })
        .filter((x): x is IntegrationsLibraryOption => x !== null);
    },
    staleTime: 60 * 1000,
  });

  const libraries = useMemo(() => librariesQuery.data ?? [], [librariesQuery.data]);

  useEffect(() => {
    if (libraries.length > 0 && !selectedLibraryId) {
      setSelectedLibraryId(libraries[0].id);
    }
  }, [libraries, selectedLibraryId]);

  const probeMutation = useMutation({
    mutationFn: async (params: {
      libraryId?: string;
      endpoint: string;
      method: HttpMethod;
      scenario: ProbeScenario;
    }): Promise<ApiGuardSimulationResult> => {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      const res = await runApiGuardProbe(params, idempotencyKeyRef.current);
      if (!res.success || !res.data) {
        throw new Error(t('PROBE_ERROR'));
      }
      return res.data;
    },
    onSuccess: () => {
      idempotencyKeyRef.current = null;
    },
  });

  const runProbe = (params: { endpoint: string; method: HttpMethod; scenario: ProbeScenario }) => {
    if (!selectedLibraryId) return;
    idempotencyKeyRef.current = createIdempotencyKey();
    probeMutation.mutate({
      libraryId: selectedLibraryId,
      endpoint: params.endpoint,
      method: params.method,
      scenario: params.scenario,
    });
  };

  return {
    libraries,
    isLoadingLibraries: librariesQuery.isPending,
    librariesError: librariesQuery.isError ? t('LOAD_LIBRARIES_ERROR') : null,
    selectedLibraryId,
    setSelectedLibraryId,
    runProbe,
    resetProbeResult: probeMutation.reset,
    isProbing: probeMutation.isPending,
    probeError: probeMutation.isError ? t('PROBE_ERROR') : null,
    simulationResult: probeMutation.data ?? null,
  };
}
