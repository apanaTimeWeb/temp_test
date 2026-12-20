// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/not-found.tsx
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Database, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_DATA_RESTORE_OPERATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config';

export default async function NotFound() {
  const t = await getTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-card rounded-2xl border border-border">
      <div className="p-3 rounded-full bg-input text-text-secondary border border-border mb-4">
        <Database className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-text-primary">
        {t('not_found_title')}
      </h2>
      <p className="text-xs text-text-secondary mt-1 max-w-md">
        {t('not_found_desc')}
      </p>
      <Link
        href={SUPERADMIN_DATA_RESTORE_OPERATIONS_ROUTES.root}
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover rounded-lg shadow-sm motion-safe:transition-colors motion-safe:active:scale-[0.98]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        {t('not_found_return')}
      </Link>
    </div>
  );
}
