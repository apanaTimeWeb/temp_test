'use client';
// RESPONSIBILITY: TanStack Query orchestration, debounced filtering, pagination & CSV export for security_audit_logs.
// DATA FLOW: superadmin_security_audit_logs.api.ts -> useSuperadminSecurityAuditLogs -> SuperadminSecurityAuditLogsMain

import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchSecurityAuditLogs } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.api';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.query_keys';

export function useSuperadminSecurityAuditLogs() {
  const [operationInput, setOperationInput] = useState('');
  const [actorIdInput, setActorIdInput] = useState('');
  const [debouncedOperation, setDebouncedOperation] = useState('');
  const [debouncedActorId, setDebouncedActorId] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedOperation(operationInput.trim());
      setDebouncedActorId(actorIdInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [operationInput, actorIdInput]);

  const query = useQuery({
    queryKey: SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.list({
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
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleResetFilters = () => {
    setOperationInput('');
    setActorIdInput('');
    setDebouncedOperation('');
    setDebouncedActorId('');
    setPage(1);
  };

  const handleExportCsv = () => {
    if (items.length === 0) {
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
      items
        .map((r) => [r.id, r.occurredAt, r.actorId, r.operation, r.resourceType, r.resourceId].map(esc).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `security_audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Security audit trail CSV downloaded.', {
      id: 'superadmin:security_audit_logs:export-success',
    });
  };

  return {
    items,
    total,
    page,
    totalPages,
    setPage,
    operationInput,
    setOperationInput,
    actorIdInput,
    setActorIdInput,
    handleResetFilters,
    handleExportCsv,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
