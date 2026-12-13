'use client';

import { AdminPageLoader } from '@/app/frontend_admin/components/AdminLoader';
import { useTranslations } from 'next-intl';

export default function AdminAssetsLoading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return <AdminPageLoader size="md" icon="building" variant="contra" label={t('LOADING_PAGE')} />;
}
