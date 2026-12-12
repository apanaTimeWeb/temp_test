'use client';

type ModuleErrorProps = { error: Error & { digest?: string }; reset: () => void };

export default function ModuleError({ error, reset }: ModuleErrorProps) {
  return (
    <section className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-6 text-primary space-y-3" role="alert">
      <h2 className="text-lg font-semibold">Unable to load transactions ledger</h2>
      <p className="text-sm text-secondary">{error.message}</p>
      <button type="button" onClick={reset} className="sa-btn-primary">
        Retry
      </button>
    </section>
  );
}
