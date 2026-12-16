// RESPONSIBILITY: Canonical route for Security & Audit Logs under Module 09; delegates presentation to SuperadminSecurityAuditLogsScreen.
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { SuperadminSecurityAuditLogsScreen } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/components/SuperadminSecurityAuditLogsScreen';

export default async function SuperadminSecurityAuditLogsRoutePage() {
  const tCopy = await getTranslations('SUPERADMIN_AUDIT_LOGS');

  return (
    <div className="min-w-0" data-feature-module="superadmin_security" data-feature-route="security_audit_logs">
      <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy('COPY.MODULE_ROUTE_LOADING')}</div>}>
        <SuperadminSecurityAuditLogsScreen />
      </Suspense>
    </div>
  );
}
