'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for ID Card Generator to prevent CLS.

/** Renders a layout-matching skeleton while member ID card data loads. */
export function ManagerMembersIdCardGeneratorLoadingState() {
  return (
    <div className="space-y-6 w-full max-w-full min-w-0" role="status" aria-busy="true" data-testid="manager_members_id_card_generator-loading-state">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-56 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-10 w-36 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-48 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-48 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-40 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-48 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
