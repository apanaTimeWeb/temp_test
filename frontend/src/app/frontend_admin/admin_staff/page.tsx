import { redirect } from 'next/navigation';
import { ADMIN_STAFF_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';

export default function AdminStaffPage() {
  redirect(ADMIN_STAFF_DIRECTORY_ROUTES.ROOT);
}
