import Link from 'next/link';
import { Building2, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';

export default function SuperadminLibrariesRootNotFound() {
  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-card my-12 space-y-4" role="status">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle border border-border text-primary-text mx-auto shadow-sm">
        <Building2 size={28} />
      </div>
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Library Route Not Found</h1>
        <p className="mt-1.5 text-xs sm:text-sm text-text-secondary max-w-md mx-auto">
          The requested library management route could not be found. Return to Libraries Overview.
        </p>
      </div>
      <div>
        <Link
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs sm:text-sm shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
          href={SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES.SUPERADMIN_LIBRARIES_OVERVIEW_URLS.PAGE}
        >
          <ArrowLeft size={16} />
          <span>Back to Libraries Overview</span>
        </Link>
      </div>
    </section>
  );
}
