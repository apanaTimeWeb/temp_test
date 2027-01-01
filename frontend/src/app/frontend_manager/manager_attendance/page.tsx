import { redirect } from 'next/navigation';

export default function ManagerDomainIndexPage() {
  redirect('/manager/manager_attendance/attendance_daily');
}
