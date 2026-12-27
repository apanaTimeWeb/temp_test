'use client';

/** Layout-matching skeleton for the manager communication WhatsApp templates page. */
export function ManagerCommunicationWhatsappTemplatesLoadingState() {
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label="Loading WhatsApp templates"
    >
      <div className="h-11 w-full max-w-lg rounded-xl bg-skeleton-base" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-md bg-skeleton-base" />
          <div className="h-4 w-72 max-w-full rounded-md bg-skeleton-base" />
        </div>
        <div className="h-11 w-32 rounded-lg bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-72 rounded-xl border border-border bg-card" />
        <div className="h-72 rounded-xl border border-border bg-card lg:col-span-2" />
      </div>
    </div>
  );
}
