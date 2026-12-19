'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminCommunicationWhatsappLogsPage inside a section-level Error Boundary.

import { AdminCommunicationWhatsappLogsPage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminCommunicationWhatsappLogsMain() {
  const t = useTranslations('ADMIN_COMMUNICATION.ERROR_BOUNDARY');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminCommunicationWhatsappLogsPage />
    </AdminErrorBoundary>
  );
}
