// data_backup_operations/not-found.tsx
import Link from 'next/link';
import { CalendarClock, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';

export default function SuperadminDataBackupOperationsNotFound() {
  return (
    <div className="p-8 rounded-xl border border-border bg-card text-center space-y-4 max-w-md mx-auto my-12" data-testid="data_backup-not-found">
      <div className="p-3 rounded-full bg-purple-bg text-purple-text w-fit mx-auto">
        <CalendarClock size={24} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-bold text-text-primary">Backup Schedule Not Found</h2>
        <p className="text-xs text-text-secondary mt-1">
          The requested backup schedule or policy does not exist.
        </p>
      </div>
      <Link
        href={SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES.root}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors"
      >
        <ArrowLeft size={13} aria-hidden="true" />
        <span>Return to Backup Operations</span>
      </Link>
    </div>
  );
}
