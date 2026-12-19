'use client';
// RESPONSIBILITY: TanStack Query orchestration, debounced filtering, pagination & CSV export for security_audit_logs.
// DATA FLOW: superadmin_security_audit_logs.api.ts -> useSuperadminSecurityAuditLogs -> SuperadminSecurityAuditLogsMain

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchSecurityAuditLogs } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.api';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.query_keys';
import { readSecurityAuditLogsCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/utils/SuperadminSecurityAuditLogsScope';

export function useSuperadminSecurityAuditLogs() {
  const [operationInput, setOperationInputState] = useState('');
  const [actorIdInput, setActorIdInputState] = useState('');
  const [debouncedOperation, setDebouncedOperation] = useState('');
  const [debouncedActorId, setDebouncedActorId] = useState('');
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const limit = 20;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedOperation(operationInput.trim());
      setDebouncedActorId(actorIdInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [operationInput, actorIdInput]);

  const setOperationInput = (value: string) => {
    setOperationInputState(value);
    setPage(1);
  };

  const setActorIdInput = (value: string) => {
    setActorIdInputState(value);
    setPage(1);
  };

  const cacheScope = useMemo(() => readSecurityAuditLogsCacheScope(), []);

  const query = useQuery({
    queryKey: SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.scopedList(cacheScope, {
      operation: debouncedOperation,
      actorId: debouncedActorId,
      page,
      limit,
    }),
    queryFn: () =>
      fetchSecurityAuditLogs({
        operation: debouncedOperation || undefined,
        actorId: debouncedActorId || undefined,
        page,
        limit,
      }),
    placeholderData: keepPreviousData,
  });

  const items = query.data?.items ?? [];
  const total = query.data?.meta?.total ?? query.data?.total ?? 0;
  const totalPages = query.data?.meta?.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const hasPrevPage = query.data?.meta?.hasPrevPage ?? page > 1;
  const hasNextPage = query.data?.meta?.hasNextPage ?? page < totalPages;

  const handleResetFilters = () => {
    setOperationInputState('');
    setActorIdInputState('');
    setDebouncedOperation('');
    setDebouncedActorId('');
    setPage(1);
  };

  const handleExportCsv = async () => {
    if (total === 0 && items.length === 0) {
      toast.info('No security audit logs available to export.', {
        id: 'superadmin:security_audit_logs:export-empty',
      });
      return;
    }

    setIsExporting(true);
    try {
      const exportResult =
        total <= items.length
          ? { items }
          : await fetchSecurityAuditLogs({
              operation: debouncedOperation || undefined,
              actorId: debouncedActorId || undefined,
              page: 1,
              limit: 100,
            });
      const exportRows = exportResult.items.length > 0 ? exportResult.items : items;
      if (exportRows.length === 0) {
        toast.info('No security audit logs available to export.', {
          id: 'superadmin:security_audit_logs:export-empty',
        });
        return;
      }

      const esc = (v: unknown) => {
        const s = String(v ?? '');
        return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
      };
      const csv =
        'ID,OccurredAt,ActorID,Operation,ResourceType,ResourceID\n' +
        exportRows
          .map((r) => [r.id, r.occurredAt, r.actorId, r.operation, r.resourceType, r.resourceId].map(esc).join(','))
          .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `security_audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${exportRows.length} security audit log(s).`, {
        id: 'superadmin:security_audit_logs:export-success',
      });
    } catch (err) {
      toast.error('Failed to export security audit logs.', {
        id: 'superadmin:security_audit_logs:export-error',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return {
    items,
    total,
    page,
    totalPages,
    hasPrevPage,
    hasNextPage,
    setPage,
    operationInput,
    setOperationInput,
    actorIdInput,
    setActorIdInput,
    handleResetFilters,
    handleExportCsv,
    isExporting,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
