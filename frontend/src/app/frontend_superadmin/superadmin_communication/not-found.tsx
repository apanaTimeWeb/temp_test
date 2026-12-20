import Link from 'next/link';
import { Bell, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_COMMUNICATION_NOTICES_ROUTES } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/config/superadmin_communication_notices.url_config';

export default function SuperadminCommunicationRootNotFound() {
  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-card my-12 space-y-4" role="status">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle border border-primary-border text-primary-text mx-auto shadow-sm">
        <Bell size={28} />
      </div>
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Communication View Not Found</h1>
        <p className="mt-1.5 text-xs sm:text-sm text-text-secondary max-w-md mx-auto">
          The requested communication or notification view could not be found. Return to Notification Center.
        </p>
      </div>
      <div>
        <Link
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs sm:text-sm shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
          href={SUPERADMIN_COMMUNICATION_NOTICES_ROUTES.SUPERADMIN_COMMUNICATION_NOTICES_URLS.NOTIFICATION_CENTER_PAGE}
        >
          <ArrowLeft size={16} />
          <span>Back to Notification Center</span>
        </Link>
      </div>
    </section>
  );
}
