import AdminCommunicationComplaintsMain from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsMain';
import { Suspense } from 'react';

export default function AdminCommunicationComplaintsRoute() {
  return (
    <Suspense fallback={<div role="status" className="min-h-screen bg-page p-6 md:p-8" />}>
      <AdminCommunicationComplaintsMain />
    </Suspense>
  );
}
