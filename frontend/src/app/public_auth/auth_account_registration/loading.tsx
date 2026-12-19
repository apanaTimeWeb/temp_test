import { useTranslations } from 'next-intl';

/** Route-segment loading UI matching the registration card layout to minimize CLS. */
export default function PublicAuthLoading() {
  const t = useTranslations('AUTH.loading');
  return (
    <main className="min-h-screen bg-page p-4 text-text-primary" aria-busy="true">
      <div className="mx-auto mt-12 w-full max-w-2xl space-y-4">
        <div role="status" aria-live="polite" aria-label={t('label')}>
          <span className="sr-only">{t('label')}</span>
        </div>
        <div aria-hidden="true" className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-10">
          <div className="mx-auto h-11 w-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
          <div className="mx-auto h-6 w-2/3 rounded bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="h-11 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </main>
  );
}
