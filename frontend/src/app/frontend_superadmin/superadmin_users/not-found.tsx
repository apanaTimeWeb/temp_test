import Link from 'next/link';
import { SUPERADMIN_USERS_DIRECTORY_ROUTES } from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';

export default function SuperadminUsersRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
        <h2 className="text-xl font-bold text-text-primary">User View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested User management view or profile could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_USERS_DIRECTORY_ROUTES.SUPERADMIN_USERS_DIRECTORY_URLS.PAGE}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:opacity-90"
          >
            Back to Users Directory
          </Link>
        </div>
      </div>
    </div>
  );
}
