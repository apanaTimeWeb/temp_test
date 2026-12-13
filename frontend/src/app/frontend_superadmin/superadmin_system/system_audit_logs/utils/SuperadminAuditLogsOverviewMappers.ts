import type { Log } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewPageClientComponentTypes';

export function mapBackendAuditLogToUi(raw: Record<string, unknown>): Log {
  const rawAction = String(raw.action ?? 'Updated');
  const upper = rawAction.toUpperCase();
  const action: Log['action'] =
    rawAction === 'Created' || rawAction === 'Updated' || rawAction === 'Deleted' || rawAction === 'Fee_Collected'
      ? rawAction
      : upper.includes('CREATE') || upper.includes('INSERT')
        ? 'Created'
        : upper.includes('DELETE') || upper.includes('REMOVE')
          ? 'Deleted'
          : upper.includes('FEE') || upper.includes('PAYMENT')
            ? 'Fee_Collected'
            : 'Updated';

  return {
    ...(raw as Partial<Log>),
    id: String(raw.id ?? ''),
    time: String(raw.time ?? raw.occurredAt ?? ''),
    user: String(raw.user ?? raw.actorId ?? 'system'),
    entity: String(raw.entity ?? raw.resourceType ?? 'Platform'),
    target: String(raw.target ?? raw.resourceId ?? raw.id ?? ''),
    action,
    ip: String(raw.ip ?? '—'),
    detail: String(raw.detail ?? `${rawAction} by ${String(raw.actorId ?? 'system')}`),
  };
}
