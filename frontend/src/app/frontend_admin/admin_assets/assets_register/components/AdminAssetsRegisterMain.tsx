'use client';
// RESPONSIBILITY: Thin main shell wrapping AdminAssetsRegisterPage inside a section-level Error Boundary.

import { AdminAssetsRegisterPage } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterPage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { useTranslations } from 'next-intl';

export default function AdminAssetsRegisterMain() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('ROUTE_ERROR_RETRY')}
    >
      <AdminAssetsRegisterPage />
    </AdminErrorBoundary>
  );
}
