'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminCommunicationComplaintsPage inside a section-level Error Boundary.

import { AdminCommunicationComplaintsPage } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminCommunicationComplaintsMain() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminCommunicationComplaintsPage />
    </AdminErrorBoundary>
  );
}
