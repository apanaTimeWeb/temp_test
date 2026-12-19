'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminCommunicationNotificationCenterPage inside a section-level Error Boundary.

import { AdminCommunicationNotificationCenterPage } from '@/app/frontend_admin/admin_communication/communication_notification_center/components/AdminCommunicationNotificationCenterPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminCommunicationNotificationCenterMain() {
  const t = useTranslations('ADMIN_COMMUNICATION.ERROR_BOUNDARY');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminCommunicationNotificationCenterPage />
    </AdminErrorBoundary>
  );
}
