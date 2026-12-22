'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminCommunicationWhatsappTemplatesPage inside a section-level Error Boundary.

import { AdminCommunicationWhatsappTemplatesPage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminCommunicationWhatsappTemplatesMain() {
  const t = useTranslations('ADMIN_COMMUNICATION.ERROR_BOUNDARY');
  return (
    <AdminErrorBoundary
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
      <AdminCommunicationWhatsappTemplatesPage />
    </AdminErrorBoundary>
  );
}
