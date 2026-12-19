'use client';

import {
  fetchManagerIdCardGenerator,
  generateManagerIdCard,
  recordManagerIdCardPrint,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_STUDENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.query_keys';
import type { ManagerMembersIdCardGeneratorTenantScope } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 ID card candidates query -> retry-safe issue/print tracking mutations. */

export function useManagerIdCardGenerator(scope: ManagerMembersIdCardGeneratorTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_id_card_generator.errors');
  const queryClient = useQueryClient();
  const issueKeyRef = useRef<string | null>(null);
  const printKeyRef = useRef<string | null>(null);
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
        const issueKey = (issueKeyRef.current ??= createIdempotencyKey());
        const genRes = await generateManagerIdCard(
          { memberId: vars.memberId, templateCode: vars.templateCode ?? 'STANDARD_QR' },
          issueKey,
        );
        if (!genRes.success) {
          throw Object.assign(new Error('ID_CARD_GENERATE_FAILED'), {
            code: genRes.errorCode,
            status: genRes.statusCode,
          });
        }
        issueKeyRef.current = null;
        if (genRes.data && typeof genRes.data === 'object' && 'id' in genRes.data) {
          targetCardId = String((genRes.data as { id?: unknown }).id ?? '');
        }
      }
      if (targetCardId) {
        const printKey = (printKeyRef.current ??= createIdempotencyKey());
        const printRes = await recordManagerIdCardPrint(targetCardId, printKey);
        if (!printRes.success) {
          throw Object.assign(new Error('ID_CARD_PRINT_FAILED'), {
            code: printRes.errorCode,
            status: printRes.statusCode,
          });
        }
      }
    },
    onSuccess: () => {
      issueKeyRef.current = null;
      printKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope) });
    },
    onError: (err) => {
      const status = typeof err === 'object' && err !== null && 'status' in err ? err.status : undefined;
      logger.warn('Failed to record ID card print activity', { status });
      toast.error(tErrors('GENERIC_BODY'), { id: 'idcard-print-error' });
    },
  });

  const recordPrintActivity = useCallback(
    (vars: { memberId: string; cardId?: string; templateCode?: string }) => {
      if (printMutation.isPending) return;
      printMutation.mutate(vars);
    },
    [printMutation],
  );

  return { ...query, recordPrintActivity, isRecordingPrint: printMutation.isPending };
}
