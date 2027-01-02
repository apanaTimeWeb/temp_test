'use client';

import {
  fetchManagerIdCardGenerator,
  fetchManagerStudentById,
  generateManagerIdCard,
  recordManagerIdCardPrint,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_STUDENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.query_keys';
import type { ManagerMembersIdCardGeneratorTenantScope } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import {
  extractIdCardErrorMeta,
  IdCardRequestError,
  nextIdCardIdempotencyKey,
  resolveIdCardErrorKey,
  resolveSafeIdCardErrorMessage,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorCurrencyFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: Tenant scope -> TanStack Query v5 ID card candidates query -> retry-safe issue/print tracking mutations. */

export function useManagerIdCardGenerator(scope: ManagerMembersIdCardGeneratorTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_id_card_generator.errors');
  const queryClient = useQueryClient();
  const issueKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const printKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const query = useQuery({
    queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope),
    queryFn: fetchManagerIdCardGenerator,
    staleTime: 30_000,
  });

  const printMutation = useMutation({
    mutationFn: async (vars: { memberId: string; cardId?: string; templateCode?: string }) => {
      let targetCardId = vars.cardId;
      if (!targetCardId) {
        const templateCode = vars.templateCode ?? 'STANDARD_QR';
        const issueKey = nextIdCardIdempotencyKey(issueKeyRef, JSON.stringify({ memberId: vars.memberId, templateCode }), createIdempotencyKey);
        const genRes = await generateManagerIdCard({ memberId: vars.memberId, templateCode }, issueKey);
        if (!genRes.success) {
          throw new IdCardRequestError(genRes.message || 'ID_CARD_GENERATE_FAILED', genRes.statusCode, genRes.errorCode);
        }
        issueKeyRef.current = null;
        if (genRes.data && typeof genRes.data === 'object' && 'id' in genRes.data) {
          targetCardId = String((genRes.data as { id?: unknown }).id ?? '');
        }
      }
      if (targetCardId) {
        const printKey = nextIdCardIdempotencyKey(printKeyRef, targetCardId, createIdempotencyKey);
        const printRes = await recordManagerIdCardPrint(targetCardId, printKey);
        if (!printRes.success) {
          throw new IdCardRequestError(printRes.message || 'ID_CARD_PRINT_FAILED', printRes.statusCode, printRes.errorCode);
        }
        const rawPw = printRes.data && typeof printRes.data === 'object' ? (printRes.data as { wifiPassword?: unknown }).wifiPassword : null;
        return typeof rawPw === 'string' && rawPw.trim().length > 0 ? rawPw : null;
      }
      return null;
    },
    onSuccess: () => {
      issueKeyRef.current = null;
      printKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope) });
    },
    onError: (err) => {
      const meta = extractIdCardErrorMeta(err);
      logger.warn('Failed to record ID card print activity', meta);
      const fallback = tErrors(resolveIdCardErrorKey(meta.statusCode, meta.errorCode));
      toast.error(resolveSafeIdCardErrorMessage(meta.message, meta.statusCode, meta.errorCode, fallback), { id: 'idcard-print-error' });
    },
  });

  const recordPrintForTarget = useCallback(
    async (vars: { memberId: string; cardId?: string; templateCode?: string }): Promise<{ ok: boolean; wifiPassword: string | null }> => {
      if (printMutation.isPending) return { ok: false, wifiPassword: null };
      try {
        const wifiPassword = await printMutation.mutateAsync(vars);
        return { ok: true, wifiPassword: wifiPassword ?? null };
      } catch {
        return { ok: false, wifiPassword: null };
      }
    },
    [printMutation],
  );

  const recordPrintActivity = useCallback(
    async (vars: { memberId: string; cardId?: string; templateCode?: string }): Promise<boolean> =>
      (await recordPrintForTarget(vars)).ok,
    [recordPrintForTarget],
  );

  return { ...query, recordPrintActivity, recordPrintForTarget, isRecordingPrint: printMutation.isPending };
}

/** Lazily loads single-member Wi-Fi password for active selected card (never leaked in bulk /candidates). */
export function useSelectedIdCardWifiPassword(selected: { id: string; status: string; wifiConfigured?: boolean; wifiPassword?: string } | undefined) {
  const [cache, setCache] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!selected || selected.status !== 'Active' || !selected.wifiConfigured || selected.wifiPassword || cache[selected.id]) return;
    let cancelled = false;
    void fetchManagerStudentById(selected.id)
      .then((detail) => {
        if (!cancelled && detail.wifiPassword) {
          setCache((prev) => ({ ...prev, [selected.id]: detail.wifiPassword as string }));
        }
      })
      .catch((err) => {
        logger.warn('Failed to fetch member Wi-Fi password for ID card', { memberId: selected.id, error: err instanceof Error ? err.message : String(err) });
      });
    return () => { cancelled = true; };
  }, [selected, cache]);
  return cache;
}
