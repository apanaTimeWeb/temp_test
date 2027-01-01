import { redirect } from 'next/navigation';

export default function ManagerDomainIndexPage() {
  redirect('/manager/manager_communication/communication_complaints');
}
