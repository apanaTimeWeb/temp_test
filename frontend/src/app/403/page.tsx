import Link from 'next/link';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <main className="min-h-screen bg-bg-page text-text-primary flex items-center justify-center px-4 py-12">
      <section
        aria-labelledby="forbidden-heading"
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm"
      >
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-bg text-danger-text border border-border">
          <ShieldAlert size={28} strokeWidth={2} aria-hidden="true" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-danger-text">403 Forbidden</p>
        <h1 id="forbidden-heading" className="mt-2 text-2xl font-bold text-text-primary">
          Access Denied
        </h1>
        <p className="mt-3 text-sm text-text-secondary">
          You do not have permission to access this portal or resource. Please sign in with an authorized account.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <Link
            href="/auth/login"
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors"
            data-testid="forbidden-sign-in-link"
          >
            <LogIn size={18} strokeWidth={2} aria-hidden="true" />
            <span>Sign In</span>
          </Link>
          <Link
            href="/superadmin/superadmin_dashboard/dashboard_overview"
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
            data-testid="forbidden-dashboard-link"
          >
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
