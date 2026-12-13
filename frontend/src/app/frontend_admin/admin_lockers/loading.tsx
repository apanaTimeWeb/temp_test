'use client';

import { AdminPageLoader } from '@/app/frontend_admin/components/AdminLoader';
import { useTranslations } from 'next-intl';

export default function AdminLockersLoading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return <AdminPageLoader size="md" icon="lock" variant="contra" label={t('LOADING_PAGE')} />;
}
