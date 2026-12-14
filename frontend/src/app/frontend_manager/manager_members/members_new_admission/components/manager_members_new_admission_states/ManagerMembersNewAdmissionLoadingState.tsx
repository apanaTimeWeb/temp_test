'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for the New Admission form to prevent CLS.

/** Renders a layout-matching skeleton while the admission route or options are loading. */
export function ManagerMembersNewAdmissionLoadingState() {
  return (
    <div className="space-y-6 w-full max-w-full min-w-0" role="status" aria-busy="true" data-testid="manager_members_new_admission-loading-state">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-64 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-10 w-36 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-h-96 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-48 rounded bg-surface motion-safe:animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {['f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6'].map((key) => (
              <div key={key} className="h-11 rounded-xl bg-surface motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-40 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-32 rounded-xl bg-surface motion-safe:animate-pulse" />
          <div className="h-11 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
