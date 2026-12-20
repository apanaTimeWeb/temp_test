// data_backup_operations/not-found.tsx
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CalendarClock, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';

export default async function SuperadminDataBackupOperationsNotFound() {
  const t = await getTranslations('SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY');
  return (
    <div className="p-8 rounded-xl border border-border bg-card text-center space-y-4 max-w-md mx-auto my-12" data-testid="data_backup-not-found">
      <div className="p-3 rounded-full bg-purple-bg text-purple-text w-fit mx-auto">
        <CalendarClock size={24} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-bold text-text-primary">{t('not_found_title')}</h2>
        <p className="text-xs text-text-secondary mt-1">
          {t('not_found_desc')}
        </p>
      </div>
      <Link
        href={SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES.root}
        className="inline-flex min-h-11 items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors"
      >
        <ArrowLeft size={13} aria-hidden="true" />
        <span>{t('not_found_back')}</span>
      </Link>
    </div>
  );
}
