// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/not-found.tsx
import Link from 'next/link';
import { History, ArrowLeft } from 'lucide-react';
import { IMPORT_MIGRATION_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-card rounded-2xl border border-border">
      <div className="p-3 rounded-full bg-input text-text-secondary border border-border mb-4">
        <History className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-text-primary">
        Migration Batch Not Found
      </h2>
      <p className="text-xs text-text-secondary mt-1 max-w-md">
        The requested migration batch or rollback snapshot does not exist.
      </p>
      <Link
        href={IMPORT_MIGRATION_ROUTES.INDEX}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover rounded-lg shadow-sm motion-safe:transition-colors motion-safe:active:scale-[0.98]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Return to Migration Center
      </Link>
    </div>
  );
}
