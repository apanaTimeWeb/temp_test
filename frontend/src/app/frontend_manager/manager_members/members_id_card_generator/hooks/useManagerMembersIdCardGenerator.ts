'use client';

import {
  fetchManagerIdCardGenerator,
  generateManagerIdCard,
  recordManagerIdCardPrint,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_STUDENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.query_keys';
import type { ManagerMembersIdCardGeneratorTenantScope } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 ID card candidates query -> issue/print tracking mutations. */

export function useManagerIdCardGenerator(scope: ManagerMembersIdCardGeneratorTenantScope = {}) {
  const queryClient = useQueryClient();
  const printKeyRef = useRef<string | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const query = useQuery({
    queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope),
    queryFn: fetchManagerIdCardGenerator,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const printMutation = useMutation({
    mutationFn: async (vars: { memberId: string; cardId?: string; templateCode?: string }) => {
      const key = printKeyRef.current ?? createIdempotencyKey();
      printKeyRef.current = key;
      let targetCardId = vars.cardId;
      if (!targetCardId) {
        const genRes = await generateManagerIdCard(
          { memberId: vars.memberId, templateCode: vars.templateCode ?? 'STANDARD_QR' },
          key,
        );
        if (!genRes.success) {
          throw new Error(genRes.message || 'Unable to generate ID card.');
        }
        if (genRes.data && typeof genRes.data === 'object' && 'id' in genRes.data) {
          targetCardId = String((genRes.data as { id?: unknown }).id ?? '');
        }
      }
      if (targetCardId) {
        const printRes = await recordManagerIdCardPrint(targetCardId, createIdempotencyKey());
        if (!printRes.success) {
          throw new Error(printRes.message || 'Unable to record print event.');
        }
      }
    },
    onSuccess: () => {
      printKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : 'Unable to record ID card print.', {
        id: 'idcard-print-error',
      });
    },
  });

  const recordPrintActivity = useCallback(
    (vars: { memberId: string; cardId?: string; templateCode?: string }) => {
      printKeyRef.current = createIdempotencyKey();
      printMutation.mutate(vars);
    },
    [printMutation],
  );

  return { ...query, recordPrintActivity };
}
