'use client';
import { useTranslations } from 'next-intl';

export default function ManagerDashboardOverviewError({ reset }: { reset: () => void }) {
  const tManagerUi = useTranslations('manager.manager_dashboard.errors');
  return (
    <main className="min-h-screen bg-page p-6 flex items-center justify-center">
      <section className="max-w-md rounded-xl border border-border bg-card p-6 shadow-card text-center" role="alert">
        <h2 className="text-section-title font-semibold text-danger-text">{tManagerUi('MODULE_ERROR')}</h2>
        <p className="mt-2 text-body text-text-secondary">{tManagerUi('GENERIC_BODY')}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 min-w-28 rounded-md bg-primary px-4 py-2 text-body font-medium text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {tManagerUi('RETRY')}
        </button>
      </section>
    </main>
  );
}
