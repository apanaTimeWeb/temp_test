'use client';

import {
  createManagerAlumniRecord,
  deleteManagerAlumniRecord,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import {
  AlumniRequestError,
  extractAlumniErrorMeta,
  isAlumniActionable4xx,
  nextAlumniIdempotencyKey,
  parseAlumniArrayPayload,
  resolveAlumniErrorKey,
  toAlumniCreatePayload,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from '@/lib/toast';

export { useManagerMembersAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniActiveMembers';

const EMPTY_RECORDS: MembersAlumniRow[] = [];
const DEFAULT_ALUMNI_LIMIT = 25;
interface AlumniSummary { totalCount: number; examTotalCount: number; clearedCount: number; officersCount: number; totalTenureMonths: number; successRatePct: number | null; officersPct: number; avgTenureMonths: number }
interface AlumniPageMeta { total: number; page: number; limit: number; totalPages: number; summary?: AlumniSummary }
interface AlumniPageResult { items: MembersAlumniRow[]; meta: AlumniPageMeta }
const parseSummary = (raw: unknown): AlumniSummary | undefined => {
  const s = (raw as { summary?: Partial<AlumniSummary> } | undefined)?.summary;
  if (!s || typeof s.totalCount !== 'number' || typeof s.officersPct !== 'number' || typeof s.avgTenureMonths !== 'number') return undefined;
  return {
    totalCount: s.totalCount, examTotalCount: Number(s.examTotalCount ?? 0), clearedCount: Number(s.clearedCount ?? 0),
    officersCount: Number(s.officersCount ?? 0), totalTenureMonths: Number(s.totalTenureMonths ?? 0),
    successRatePct: typeof s.successRatePct === 'number' ? s.successRatePct : null,
    officersPct: s.officersPct, avgTenureMonths: s.avgTenureMonths,
  };
};
const buildMeta = (raw: unknown, count: number, page: number, limit: number): AlumniPageMeta => {
  const m = raw as Partial<AlumniPageMeta> | undefined;
  const total = typeof m?.total === 'number' ? m.total : count;
  const effLimit = typeof m?.limit === 'number' && m.limit > 0 ? m.limit : limit;
  const effPage = typeof m?.page === 'number' && m.page > 0 ? m.page : page;
  const summary = parseSummary(raw);
  return { total, page: effPage, limit: effLimit, totalPages: typeof m?.totalPages === 'number' ? m.totalPages : Math.max(0, Math.ceil(total / effLimit)), ...(summary ? { summary } : {}) };
};
/** DATA FLOW: Tenant scope -> TanStack Query v5 paginated alumni query -> idempotent POST/DELETE mutations -> cache reconciliation. */
export function useManagerMembersAlumniData(scope: ManagerMembersAlumniTenantScope = {}, options?: { page?: number; limit?: number; search?: string; year?: string; status?: string; examStatus?: string }) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const recordsKey = MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope);
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, Math.min(100, options?.limit ?? DEFAULT_ALUMNI_LIMIT));
  const search = options?.search?.trim() || undefined;
  const listParams = useMemo(() => ({ page, limit, ...(search ? { search } : {}), ...(options?.year ? { year: options.year } : {}), ...(options?.status ? { status: options.status } : {}), ...(options?.examStatus ? { examStatus: options.examStatus } : {}) }), [page, limit, search, options?.year, options?.status, options?.examStatus]);

  const recordsQuery = useQuery({
    queryKey: [...recordsKey, listParams] as const,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<AlumniPageResult> => {
      let res: Awaited<ReturnType<typeof fetchManagerAlumniRecords>>;
      try {
        res = await fetchManagerAlumniRecords(listParams);
      } catch (err) {
        const meta = extractAlumniErrorMeta(err);
        const safeMsg = tErrors(resolveAlumniErrorKey(meta.statusCode, meta.errorCode, 'LOAD_FAILED'));
        logger.warn('Alumni records query threw an error', { isErrorInstance: err instanceof Error, ...meta });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new AlumniRequestError(safeMsg, meta.statusCode, meta.errorCode);
      }
      if (!res.success) {
        const fallback = tErrors(resolveAlumniErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
        const safeMsg = isAlumniActionable4xx(res.statusCode, res.errorCode) ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback) : fallback;
        logger.warn('Failed to fetch alumni records', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new AlumniRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      const items = parseAlumniArrayPayload(res.data) as MembersAlumniRow[];
      return { items, meta: buildMeta(res.meta, items.length, page, limit) };
    },
  });

  const setRecords = useCallback(
    (updater: SetStateAction<MembersAlumniRow[]>) => {
      queryClient.setQueryData<AlumniPageResult>([...recordsKey, listParams], (prev) => {
        const cur = prev?.items ?? EMPTY_RECORDS;
        const nextItems = typeof updater === 'function' ? updater(cur) : updater;
        return { items: nextItems, meta: prev?.meta ?? { total: nextItems.length, page, limit, totalPages: Math.max(0, Math.ceil(nextItems.length / limit)) } };
      });
    },
    [queryClient, recordsKey, listParams, page, limit],
  );

  const createMutation = useMutation({
    mutationFn: async (newRecord: MembersAlumniRow) => {
      const payload = toAlumniCreatePayload(newRecord);
      const res = await createManagerAlumniRecord(payload, nextAlumniIdempotencyKey(createKeyRef, JSON.stringify(payload), createIdempotencyKey));
      if (!res.success || !res.data || typeof res.data !== 'object') {
        const statusCode = res.success ? undefined : res.statusCode;
        const errorCode = res.success ? 'EMPTY_DATA' : res.errorCode;
        const fallback = tErrors(resolveAlumniErrorKey(statusCode, errorCode, 'CREATE_FAILED'));
        const safeMsg = !res.success && isAlumniActionable4xx(statusCode, errorCode) ? resolveSafeApiErrorMessage(res.message, statusCode, fallback) : fallback;
        logger.warn('Failed to create alumni record', { errorCode, statusCode });
        throw new AlumniRequestError(safeMsg, statusCode, errorCode);
      }
      return { ...newRecord, id: String(res.data.id ?? newRecord.id) };
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: recordsKey }),
        queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.activeMembers(tenantScope) }),
      ]);
    },
    onError: (err) => toast.error(err instanceof AlumniRequestError ? err.message : tErrors('CREATE_FAILED'), { id: 'alumni-create-error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteManagerAlumniRecord(id, nextAlumniIdempotencyKey(deleteKeyRef, id, createIdempotencyKey));
      if (!res.success) {
        const fallback = tErrors(resolveAlumniErrorKey(res.statusCode, res.errorCode, 'DELETE_FAILED'));
        const safeMsg = isAlumniActionable4xx(res.statusCode, res.errorCode) ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback) : fallback;
        logger.warn('Failed to delete alumni record', { errorCode: res.errorCode, statusCode: res.statusCode });
        throw new AlumniRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: recordsKey }); },
    onError: (err) => toast.error(err instanceof AlumniRequestError ? err.message : tErrors('DELETE_FAILED'), { id: 'alumni-delete-error' }),
  });

  const createAlumni = useCallback(async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; record?: MembersAlumniRow; error?: string }> => {
    try { return { ok: true, record: await createMutation.mutateAsync(newRecord) }; } catch (err) {
      return { ok: false, error: err instanceof AlumniRequestError ? err.message : tErrors('CREATE_FAILED') };
    }
  }, [createMutation, tErrors]);

  const deleteAlumni = useCallback(async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try { await deleteMutation.mutateAsync(id); return { ok: true }; } catch (err) {
      return { ok: false, error: err instanceof AlumniRequestError ? err.message : tErrors('DELETE_FAILED') };
    }
  }, [deleteMutation, tErrors]);

  const errorMessage = recordsQuery.isError
    ? recordsQuery.error instanceof AlumniRequestError ? recordsQuery.error.message : tErrors('LOAD_FAILED')
    : null;

  const items = recordsQuery.data?.items ?? EMPTY_RECORDS;
  const meta = recordsQuery.data?.meta ?? buildMeta(undefined, items.length, page, limit);
  return {
    records: items, meta, summary: meta.summary ?? null, setRecords, createAlumni, deleteAlumni,
    isLoading: recordsQuery.isPending, isError: recordsQuery.isError,
    error: errorMessage, refetch: recordsQuery.refetch,
    isMutating: createMutation.isPending || deleteMutation.isPending,
  };
}
