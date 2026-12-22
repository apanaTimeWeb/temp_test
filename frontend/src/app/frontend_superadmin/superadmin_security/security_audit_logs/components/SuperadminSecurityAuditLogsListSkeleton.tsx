// RESPONSIBILITY: Leaf-local accessible loading skeleton for security_audit_logs (no cross-module loader import).
// FLOW: loading.tsx -> SuperadminSecurityAuditLogsListSkeleton -> reduced-motion-safe skeleton UI

'use client';

const ROW_KEYS = ['one', 'two', 'three', 'four', 'five'] as const;

export default function SuperadminSecurityAuditLogsListSkeleton() {
  return (
    <section
      className="min-w-0 space-y-6 p-4 md:p-6"
      role="status"
      aria-busy="true"
      aria-label="Loading Security Audit Logs"
      data-testid="superadmin-security-audit-logs-list-skeleton"
    >
      <span className="sr-only">Loading Security Audit Logs</span>
      <div className="h-20 rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      <div className="h-14 rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      <div className="space-y-3" aria-hidden="true">
        {ROW_KEYS.map((key) => (
          <div key={key} className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </section>
  );
}
