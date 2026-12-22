import Link from 'next/link';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTES } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/config/superadmin_audit_logs.url_config';

export default function SuperadminSystemRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
        <h2 className="text-xl font-bold text-text-primary">System View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested System management view could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTES.SUPERADMIN_AUDIT_LOGS_OVERVIEW_URLS.PAGE}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:opacity-90"
          >
            Back to Audit Logs
          </Link>
        </div>
      </div>
    </div>
  );
}
